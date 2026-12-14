/**
 * Fills Exercise.nameRo from brand/data/exercise-names-ro.json.
 *
 * Usage:
 *   pnpm import:exercise-names-ro            # database from .env
 *   pnpm import:exercise-names-ro:prod       # database from .env.production
 *   add -- --dry-run to only report what would change
 *
 * Matches each entry by slugEn, then by nameEn when the slug is missing in the database.
 * Safe to re-run: it only writes names that differ.
 */
import path from "path";
import fs from "fs";

import { PrismaClient } from "@prisma/client";

interface ExerciseNameRo {
  slugEn: string;
  en: string;
  ro: string;
}

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

async function main() {
  const file = path.join(process.cwd(), "brand", "data", "exercise-names-ro.json");
  const entries = JSON.parse(fs.readFileSync(file, "utf-8")) as ExerciseNameRo[];

  const exercises = await prisma.exercise.findMany({ select: { id: true, slugEn: true, nameEn: true, name: true, nameRo: true } });
  const bySlug = new Map(exercises.filter((e) => e.slugEn).map((e) => [e.slugEn!, e]));
  const byName = new Map(exercises.map((e) => [(e.nameEn || e.name).trim().toLowerCase(), e]));

  let updated = 0;
  let unchanged = 0;
  const notFound: string[] = [];

  for (const entry of entries) {
    const exercise = bySlug.get(entry.slugEn) ?? byName.get(entry.en.trim().toLowerCase());
    if (!exercise) {
      notFound.push(`${entry.slugEn} (${entry.en})`);
      continue;
    }
    if (exercise.nameRo === entry.ro) {
      unchanged++;
      continue;
    }
    if (!dryRun) {
      await prisma.exercise.update({ where: { id: exercise.id }, data: { nameRo: entry.ro } });
    }
    updated++;
  }

  const withoutRo = exercises.length - (await prisma.exercise.count({ where: { nameRo: { not: null } } }));

  console.log(`${dryRun ? "[dry run] would update" : "Updated"}: ${updated}, unchanged: ${unchanged}, not found: ${notFound.length}`);
  if (notFound.length) console.log(`Not in the database:\n  ${notFound.join("\n  ")}`);
  console.log(`Exercises in the database still without a Romanian name: ${withoutRo}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
