/**
 * Fills Exercise.descriptionRo and Exercise.introductionRo.
 *
 * - descriptionRo comes from brand/data/exercise-descriptions-ro.json ([{ slugEn, descriptionRo }]).
 * - introductionRo is built here from introductionEn when it is the usual metadata line
 *   ("<strong>Beginner</strong> · Chest · Barbell"), by translating each part; a free-text introduction
 *   takes its translation from the JSON entry (introductionRo), if there is one.
 *
 * Usage:
 *   pnpm import:exercise-descriptions-ro            # database from .env
 *   pnpm import:exercise-descriptions-ro:prod       # database from .env.production
 *   add -- --dry-run to only report what would change
 *
 * Safe to re-run: it only writes values that differ.
 */
import path from "path";
import fs from "fs";

import { PrismaClient } from "@prisma/client";

interface ExerciseDescriptionRo {
  slugEn: string;
  descriptionRo: string;
  introductionRo?: string | null;
}

/** Parts of the metadata introduction line (level, muscle group, equipment) */
const INTRO_PARTS: Record<string, string> = {
  Beginner: "Începător",
  Intermediate: "Intermediar",
  Advanced: "Avansat",
  Abdominals: "Abdominali",
  Abductors: "Abductori",
  Adductors: "Aductori",
  Biceps: "Biceps",
  Calves: "Gambe",
  Chest: "Piept",
  Forearms: "Antebrațe",
  Glutes: "Fesieri",
  Hamstrings: "Femurali",
  Lats: "Dorsali",
  "Lower Back": "Zona lombară",
  "Middle Back": "Mijlocul spatelui",
  Neck: "Gât",
  Quadriceps: "Cvadricepși",
  Shoulders: "Umeri",
  Traps: "Trapez",
  Triceps: "Triceps",
  Bands: "Bandă elastică",
  Barbell: "Bară",
  "Body Only": "Greutatea corpului",
  Cable: "Scripete",
  Dumbbell: "Gantere",
  "E-Z Curl Bar": "Bară EZ",
  "Exercise Ball": "Minge de fitness",
  "Foam Roll": "Rolă de masaj",
  Kettlebells: "Kettlebell",
  Machine: "Aparat",
  "Medicine Ball": "Minge medicinală",
  Other: "Altele",
};

function translatePart(part: string): string | null {
  const strong = part.match(/^<strong>(.*)<\/strong>$/);
  const text = strong ? strong[1] : part;
  // "Shoulders, Triceps"
  const words = text.split(",").map((word) => INTRO_PARTS[word.trim()]);
  if (words.some((word) => !word)) return null;
  const translated = words.join(", ");
  return strong ? `<strong>${translated}</strong>` : translated;
}

/** The Romanian metadata line, or null when the introduction is free text or has an unknown part */
function translateIntroduction(introductionEn: string): string | null {
  const inner = introductionEn.trim().replace(/^<p>/, "").replace(/<\/p>$/, "");
  const parts = inner.split("·").map((part) => part.trim());
  const translated = parts.map(translatePart);
  if (translated.some((part) => part === null)) return null;
  const line = translated.join(" · ");
  return introductionEn.trim().startsWith("<p>") ? `<p>${line}</p>` : line;
}

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

async function main() {
  const file = path.join(process.cwd(), "brand", "data", "exercise-descriptions-ro.json");
  const entries = JSON.parse(fs.readFileSync(file, "utf-8")) as ExerciseDescriptionRo[];
  const bySlug = new Map(entries.map((entry) => [entry.slugEn, entry]));

  const exercises = await prisma.exercise.findMany({
    select: { id: true, slugEn: true, introductionEn: true, descriptionRo: true, introductionRo: true },
  });

  let updated = 0;
  let unchanged = 0;
  const withoutDescription: string[] = [];
  const introNotTranslated: string[] = [];

  for (const exercise of exercises) {
    const entry = exercise.slugEn ? bySlug.get(exercise.slugEn) : undefined;
    if (!entry) withoutDescription.push(exercise.slugEn ?? exercise.id);

    let introductionRo: string | null = exercise.introductionRo;
    if (exercise.introductionEn) {
      introductionRo = translateIntroduction(exercise.introductionEn) ?? entry?.introductionRo ?? null;
      if (!introductionRo) introNotTranslated.push(exercise.slugEn ?? exercise.id);
    }
    const descriptionRo = entry?.descriptionRo ?? exercise.descriptionRo;

    if (descriptionRo === exercise.descriptionRo && introductionRo === exercise.introductionRo) {
      unchanged++;
      continue;
    }
    if (!dryRun) {
      await prisma.exercise.update({ where: { id: exercise.id }, data: { descriptionRo, introductionRo } });
    }
    updated++;
  }

  console.log(`${dryRun ? "[dry run] would update" : "Updated"}: ${updated}, unchanged: ${unchanged}`);
  if (withoutDescription.length) {
    console.log(`No Romanian description in the file (${withoutDescription.length}):\n  ${withoutDescription.join("\n  ")}`);
  }
  if (introNotTranslated.length) {
    console.log(`Introduction left untranslated (${introNotTranslated.length}):\n  ${introNotTranslated.join("\n  ")}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
