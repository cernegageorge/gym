/**
 * Removes the duplicate exercises listed in brand/data/duplicate-exercises.json.
 *
 * For each pair, moves to the exercise kept everything that points to the duplicate (workout session
 * exercises, program session exercises, favorites), then deletes the duplicate; its attributes go with it.
 * Fails if the exercise kept is missing. A duplicate already gone is skipped.
 *
 * Usage: tsx scripts/remove-duplicate-exercises.ts [--dry-run]
 */
import path from "path";
import { readFileSync } from "fs";

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

interface DuplicateFile {
  duplicates: { remove: string; keep: string; reason: string }[];
}

async function main() {
  const file = path.join(process.cwd(), "brand/data/duplicate-exercises.json");
  const data = JSON.parse(readFileSync(file, "utf8")) as DuplicateFile;

  for (const { remove, keep } of data.duplicates) {
    const [duplicate, kept] = await Promise.all([
      prisma.exercise.findUnique({ where: { slugEn: remove }, select: { id: true } }),
      prisma.exercise.findUnique({ where: { slugEn: keep }, select: { id: true } }),
    ]);

    if (!kept) {
      console.error(`Exercise to keep not found: ${keep}`);
      process.exit(1);
    }
    if (!duplicate) {
      console.log(`${remove}: already removed`);
      continue;
    }

    const [sessions, programs, favorites] = await Promise.all([
      prisma.workoutSessionExercise.count({ where: { exerciseId: duplicate.id } }),
      prisma.programSessionExercise.count({ where: { exerciseId: duplicate.id } }),
      prisma.userFavoriteExercise.findMany({ where: { exerciseId: duplicate.id }, select: { id: true, userId: true } }),
    ]);
    console.log(`${remove} -> ${keep}: ${sessions} session exercises, ${programs} program exercises, ${favorites.length} favorites`);
    if (dryRun) continue;

    // A user who favorited both keeps one favorite: the one on the exercise kept.
    const alreadyFavorite = await prisma.userFavoriteExercise.findMany({
      where: { exerciseId: kept.id, userId: { in: favorites.map((favorite) => favorite.userId) } },
      select: { userId: true },
    });
    const usersWithKept = new Set(alreadyFavorite.map((favorite) => favorite.userId));

    await prisma.$transaction([
      prisma.workoutSessionExercise.updateMany({ where: { exerciseId: duplicate.id }, data: { exerciseId: kept.id } }),
      prisma.programSessionExercise.updateMany({ where: { exerciseId: duplicate.id }, data: { exerciseId: kept.id } }),
      prisma.userFavoriteExercise.deleteMany({ where: { exerciseId: duplicate.id, userId: { in: [...usersWithKept] } } }),
      prisma.userFavoriteExercise.updateMany({ where: { exerciseId: duplicate.id }, data: { exerciseId: kept.id } }),
      prisma.exercise.delete({ where: { id: duplicate.id } }),
    ]);
    console.log(`${remove}: removed`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
