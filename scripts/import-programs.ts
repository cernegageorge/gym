/**
 * Imports the programs in brand/data/programs-ro.json.
 *
 * Each program gets as many weeks as `progression.sets` has entries, each with the same sessions; the base
 * values of an exercise become that week's suggested sets:
 * - "reps": bodyweight repetitions, base + repsAdd[week]
 * - "time": seconds held, base + secondsAdd[week]
 * - "weighted": repetitions with an empty weight column for the user to fill in, `reps` if given, else weightedReps[week]
 *
 * The site shows the En fields for Romanian, so every language field gets the Romanian text.
 * A new program is created as a draft (published with --publish). An existing one is rebuilt with the same
 * visibility, unless someone is enrolled in it: then it is left alone, so nobody loses their progress.
 * Fails before writing anything if an exercise is missing or has neither an image nor a video.
 *
 * Usage: tsx scripts/import-programs.ts [--dry-run] [--publish]
 */
import path from "path";
import { readFileSync } from "fs";

import { ExerciseAttributeValueEnum, PrismaClient, ProgramLevel, ProgramVisibility, WorkoutSetType } from "@prisma/client";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");
const publish = process.argv.includes("--publish");

interface ProgramExercise {
  slugEn: string;
  kind: "reps" | "time" | "weighted";
  reps?: number;
  seconds?: number;
  instructions: string;
}

interface ProgramEntry {
  slug: string;
  title: string;
  description: string;
  category: string;
  level: ProgramLevel;
  type: ExerciseAttributeValueEnum;
  image: string;
  equipment: ExerciseAttributeValueEnum[];
  sessionDurationMin: number;
  progression: { sets: number[]; repsAdd: number[]; secondsAdd: number[]; weightedReps: number[] };
  weeks: { title: string; description: string }[];
  sessions: { slug: string; title: string; description: string; estimatedMinutes: number; exercises: ProgramExercise[] }[];
}

/** The same text in every language column of `field`. */
function allLanguages<F extends string>(field: F, value: string) {
  return {
    [field]: value,
    [`${field}En`]: value,
    [`${field}Es`]: value,
    [`${field}Pt`]: value,
    [`${field}Ru`]: value,
    [`${field}ZhCn`]: value,
  } as Record<F | `${F}${"En" | "Es" | "Pt" | "Ru" | "ZhCn"}`, string>;
}

function suggestedSets(exercise: ProgramExercise, program: ProgramEntry, week: number) {
  const { sets, repsAdd, secondsAdd, weightedReps } = program.progression;
  return Array.from({ length: sets[week] }, (_, setIndex) => {
    switch (exercise.kind) {
      case "reps":
        return { setIndex, types: [WorkoutSetType.REPS], valuesInt: [exercise.reps! + repsAdd[week]] };
      case "time":
        return { setIndex, types: [WorkoutSetType.TIME], valuesSec: [exercise.seconds! + secondsAdd[week]] };
      case "weighted":
        // The weight column stays empty: each user enters their own.
        return { setIndex, types: [WorkoutSetType.REPS, WorkoutSetType.WEIGHT], valuesInt: [exercise.reps ?? weightedReps[week]] };
    }
  });
}

async function main() {
  const file = path.join(process.cwd(), "brand/data/programs-ro.json");
  const { programs } = JSON.parse(readFileSync(file, "utf8")) as { programs: ProgramEntry[] };

  const slugs = [...new Set(programs.flatMap((p) => p.sessions.flatMap((s) => s.exercises.map((e) => e.slugEn))))];
  const found = await prisma.exercise.findMany({
    where: { slugEn: { in: slugs } },
    select: { id: true, slugEn: true, fullVideoImageUrl: true, fullVideoUrl: true },
  });
  const idBySlug = new Map(found.map((e) => [e.slugEn!, e.id]));
  const missing = slugs.filter((slug) => !idBySlug.has(slug));
  const withoutMedia = found.filter((e) => !e.fullVideoImageUrl && !e.fullVideoUrl).map((e) => e.slugEn);
  if (missing.length || withoutMedia.length) {
    console.error(`Missing exercises: ${missing.join(", ") || "none"}; without image or video: ${withoutMedia.join(", ") || "none"}`);
    process.exit(1);
  }
  for (const program of programs) {
    if (program.weeks.length !== program.progression.sets.length) {
      console.error(`${program.slug}: ${program.weeks.length} weeks but ${program.progression.sets.length} progression steps`);
      process.exit(1);
    }
  }

  for (const program of programs) {
    const existing = await prisma.program.findUnique({
      where: { slugEn: program.slug },
      select: { id: true, visibility: true, _count: { select: { enrollments: true } } },
    });
    if (existing && existing._count.enrollments > 0) {
      console.log(`${program.slug}: ${existing._count.enrollments} enrolled, left unchanged`);
      continue;
    }
    const visibility = existing?.visibility ?? (publish ? ProgramVisibility.PUBLISHED : ProgramVisibility.DRAFT);
    const sessionCount = program.weeks.length * program.sessions.length;
    console.log(`${program.slug}: ${existing ? "rebuild" : "create"} as ${visibility}, ${program.weeks.length} weeks, ${sessionCount} sessions`);
    if (dryRun) continue;

    await prisma.$transaction(async (tx) => {
      if (existing) await tx.program.delete({ where: { id: existing.id } });

      await tx.program.create({
        data: {
          ...allLanguages("slug", program.slug),
          ...allLanguages("title", program.title),
          ...allLanguages("description", program.description),
          category: program.category,
          image: program.image,
          level: program.level,
          type: program.type,
          durationWeeks: program.weeks.length,
          sessionsPerWeek: program.sessions.length,
          sessionDurationMin: program.sessionDurationMin,
          equipment: program.equipment,
          isPremium: false,
          visibility,
          weeks: {
            create: program.weeks.map((week, weekIndex) => ({
              weekNumber: weekIndex + 1,
              ...allLanguages("title", week.title),
              ...allLanguages("description", week.description),
              sessions: {
                create: program.sessions.map((session, sessionIndex) => ({
                  sessionNumber: sessionIndex + 1,
                  // Unique across the whole program, since session addresses only name the program.
                  ...allLanguages("slug", `saptamana-${weekIndex + 1}-${session.slug}`),
                  ...allLanguages("title", session.title),
                  ...allLanguages("description", session.description),
                  equipment: program.equipment,
                  estimatedMinutes: session.estimatedMinutes,
                  isPremium: false,
                  exercises: {
                    create: session.exercises.map((exercise, order) => ({
                      exerciseId: idBySlug.get(exercise.slugEn)!,
                      order,
                      ...allLanguages("instructions", exercise.instructions),
                      suggestedSets: { create: suggestedSets(exercise, program, weekIndex) },
                    })),
                  },
                })),
              },
            })),
          },
        },
      });
    }, { timeout: 60_000 });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
