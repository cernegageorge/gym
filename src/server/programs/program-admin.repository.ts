import { ProgramVisibility } from "@prisma/client";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/server/db";


// ---------- Programs ----------

export interface ProgramSlugs {
  slug: string;
  slugEn: string;
  slugEs: string;
  slugPt: string;
  slugRu: string;
  slugZhCn: string;
}

/** A program, other than `exceptId`, that already uses one of these slugs in any language. */
export function findProgramUsingSlugs(slugs: ProgramSlugs, exceptId?: string) {
  const { slug, slugEn, slugEs, slugPt, slugRu, slugZhCn } = slugs;
  const anyOfSlugs = { OR: [{ slug }, { slugEn }, { slugEs }, { slugPt }, { slugRu }, { slugZhCn }] };

  return prisma.program.findFirst({
    where: exceptId ? { AND: [{ id: { not: exceptId } }, anyOfSlugs] } : anyOfSlugs,
  });
}

export function createProgram(
  data: Omit<Prisma.ProgramCreateInput, "coaches" | "visibility">,
  coaches: { name: string; image: string; order: number }[],
) {
  return prisma.program.create({
    data: { ...data, visibility: ProgramVisibility.DRAFT, coaches: { create: coaches } },
    include: { coaches: true },
  });
}

/** Updates the program and replaces its coaches, in one transaction. */
export function updateProgramWithCoaches(
  programId: string,
  data: Prisma.ProgramUpdateInput,
  coaches: { name: string; image: string; order: number }[],
) {
  return prisma.$transaction(async (tx) => {
    const program = await tx.program.update({ where: { id: programId }, data });

    await tx.programCoach.deleteMany({ where: { programId } });

    if (coaches.length > 0) {
      await tx.programCoach.createMany({ data: coaches.map((coach) => ({ programId, ...coach })) });
    }

    return program;
  });
}

/** The program with whether it has at least one enrollment. */
export async function findProgramWithEnrollmentFlag(programId: string) {
  const program = await prisma.program.findUnique({
    where: { id: programId },
    select: { id: true, enrollments: { select: { id: true }, take: 1 } },
  });

  return program ? { id: program.id, hasEnrollments: program.enrollments.length > 0 } : null;
}

export function deleteProgram(programId: string) {
  return prisma.program.delete({ where: { id: programId } });
}

export function updateProgramVisibility(programId: string, visibility: ProgramVisibility) {
  return prisma.program.update({ where: { id: programId }, data: { visibility } });
}

export function findProgramsWithContent(visibility?: ProgramVisibility) {
  return prisma.program.findMany({
    where: visibility ? { visibility } : undefined,
    include: {
      coaches: { orderBy: { order: "asc" } },
      weeks: {
        include: {
          sessions: {
            include: {
              exercises: { include: { exercise: true, suggestedSets: true }, orderBy: { order: "asc" } },
            },
            orderBy: { sessionNumber: "asc" },
          },
        },
        orderBy: { weekNumber: "asc" },
      },
      enrollments: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export function findProgramWithFullDetails(id: string) {
  return prisma.program.findUnique({
    where: { id },
    include: {
      coaches: { orderBy: { order: "asc" } },
      weeks: {
        include: {
          sessions: {
            include: {
              exercises: {
                include: {
                  exercise: { include: { attributes: { include: { attributeName: true, attributeValue: true } } } },
                  suggestedSets: { orderBy: { setIndex: "asc" } },
                },
                orderBy: { order: "asc" },
              },
            },
            orderBy: { sessionNumber: "asc" },
          },
        },
        orderBy: { weekNumber: "asc" },
      },
    },
  });
}

// ---------- Weeks ----------

export function findWeek(programId: string, weekNumber: number) {
  return prisma.programWeek.findUnique({
    where: { programId_weekNumber: { programId, weekNumber } },
  });
}

export function createWeek(data: Prisma.ProgramWeekUncheckedCreateInput) {
  return prisma.programWeek.create({ data });
}

export function updateWeek(weekId: string, data: Prisma.ProgramWeekUpdateInput) {
  return prisma.programWeek.update({ where: { id: weekId }, data });
}

// ---------- Sessions ----------

export function findSessionInWeek(weekId: string, sessionNumber: number) {
  return prisma.programSession.findUnique({
    where: { weekId_sessionNumber: { weekId, sessionNumber } },
  });
}

export function findSessionWeekId(sessionId: string) {
  return prisma.programSession.findUnique({
    where: { id: sessionId },
    select: { weekId: true },
  });
}

/** Whether another session of the week already uses `slug` in the given slug column. */
export async function isSessionSlugTaken(weekId: string, exceptSessionId: string, field: keyof ProgramSlugs, slug: string) {
  const existing = await prisma.programSession.findFirst({
    where: { weekId, id: { not: exceptSessionId }, [field]: slug },
  });

  return existing !== null;
}

export function createSession(data: Prisma.ProgramSessionUncheckedCreateInput) {
  return prisma.programSession.create({ data });
}

export function updateSession(sessionId: string, data: Prisma.ProgramSessionUpdateInput) {
  return prisma.programSession.update({ where: { id: sessionId }, data });
}

// ---------- Session exercises ----------

export function findSessionExerciseAt(sessionId: string, order: number) {
  return prisma.programSessionExercise.findUnique({
    where: { sessionId_order: { sessionId, order } },
  });
}

export function createSessionExercise(data: Prisma.ProgramSessionExerciseUncheckedCreateInput) {
  return prisma.programSessionExercise.create({
    data,
    include: { exercise: true, suggestedSets: { orderBy: { setIndex: "asc" } } },
  });
}

/** Replaces the suggested sets of a session exercise, in one transaction. */
export function replaceSuggestedSets(programSessionExerciseId: string, sets: Omit<Prisma.ProgramSuggestedSetCreateManyInput, "programSessionExerciseId">[]) {
  return prisma.$transaction(async (tx) => {
    await tx.programSuggestedSet.deleteMany({ where: { programSessionExerciseId } });

    if (sets.length > 0) {
      await tx.programSuggestedSet.createMany({
        data: sets.map((set) => ({ ...set, programSessionExerciseId })),
      });
    }
  });
}

/** First 50 exercises, by name, whose French or English name contains `search`. */
export function searchExercises(search?: string) {
  return prisma.exercise.findMany({
    where: search
      ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { nameEn: { contains: search, mode: "insensitive" } }, { nameRo: { contains: search, mode: "insensitive" } }] }
      : {},
    include: { attributes: { include: { attributeName: true, attributeValue: true } } },
    orderBy: { name: "asc" },
    take: 50,
  });
}
