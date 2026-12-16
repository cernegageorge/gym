/**
 * Imports the exercises written for Cernega from brand/data/special-exercises-ro.json (breathing, pelvic floor,
 * and weight plate, bench and band exercises) and applies its "retag" list to exercises already in the database
 * (special categories, equipment that free-exercise-db tags as OTHER, stretching tags that were wrong).
 *
 * Usage:
 *   pnpm import:special-exercises          # database from .env
 *   pnpm import:special-exercises:prod     # database from .env.production
 *   add -- --dry-run to only report what would change
 *
 * Needs the migration that adds BREATHING and PELVIC_FLOOR to ExerciseAttributeValueEnum.
 * Matches exercises by slugEn, so re-running updates instead of duplicating.
 */
import path from "path";
import fs from "fs";

import { ExerciseAttributeNameEnum, ExerciseAttributeValueEnum, PrismaClient } from "@prisma/client";

type Attributes = Partial<Record<ExerciseAttributeNameEnum, ExerciseAttributeValueEnum[]>>;

interface SpecialExercise {
  slugEn: string;
  nameEn: string;
  nameRo: string;
  descriptionEn: string;
  descriptionRo: string;
  introductionRo: string;
  attributes: Attributes;
  /** An image showing exactly this exercise, with its licence; left unchanged when absent. */
  image?: { url: string; license: string; author: string };
}

interface SpecialExercisesFile {
  retag: { slugEn: string; set: Attributes }[];
  exercises: SpecialExercise[];
}

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

const attributeIds = new Map<string, { nameId: string; valueId: string }>();

async function attributeIdsFor(name: ExerciseAttributeNameEnum, value: ExerciseAttributeValueEnum) {
  const key = `${name}:${value}`;
  const cached = attributeIds.get(key);
  if (cached) return cached;
  const attributeName =
    (await prisma.exerciseAttributeName.findUnique({ where: { name } })) ?? (await prisma.exerciseAttributeName.create({ data: { name } }));
  const attributeValue =
    (await prisma.exerciseAttributeValue.findUnique({ where: { attributeNameId_value: { attributeNameId: attributeName.id, value } } })) ??
    (await prisma.exerciseAttributeValue.create({ data: { attributeNameId: attributeName.id, value } }));
  const ids = { nameId: attributeName.id, valueId: attributeValue.id };
  attributeIds.set(key, ids);
  return ids;
}

/** Replaces, for each attribute name in `attributes`, the exercise's values with the given ones. */
async function setAttributes(exerciseId: string, attributes: Attributes) {
  for (const [name, values] of Object.entries(attributes) as [ExerciseAttributeNameEnum, ExerciseAttributeValueEnum[]][]) {
    const links = [];
    for (const value of values) {
      const ids = await attributeIdsFor(name, value);
      links.push({ exerciseId, attributeNameId: ids.nameId, attributeValueId: ids.valueId });
    }
    const attributeName = await prisma.exerciseAttributeName.findUnique({ where: { name } });
    await prisma.$transaction([
      prisma.exerciseAttribute.deleteMany({ where: { exerciseId, attributeNameId: attributeName?.id } }),
      prisma.exerciseAttribute.createMany({ data: links }),
    ]);
  }
}

async function main() {
  const file = path.join(process.cwd(), "brand", "data", "special-exercises-ro.json");
  const data = JSON.parse(fs.readFileSync(file, "utf-8")) as SpecialExercisesFile;

  const slugs = [...data.retag.map((entry) => entry.slugEn), ...data.exercises.map((entry) => entry.slugEn)];
  const existing = await prisma.exercise.findMany({ where: { slugEn: { in: slugs } }, select: { id: true, slugEn: true } });
  const idBySlug = new Map(existing.map((exercise) => [exercise.slugEn, exercise.id]));

  const missingRetag = data.retag.filter((entry) => !idBySlug.has(entry.slugEn)).map((entry) => entry.slugEn);
  if (missingRetag.length > 0) {
    throw new Error(`Exercises to retag are missing from the database: ${missingRetag.join(", ")}`);
  }

  const toCreate = data.exercises.filter((entry) => !idBySlug.has(entry.slugEn)).length;

  if (dryRun) {
    console.log(`[dry run] would retag ${data.retag.length}, create ${toCreate} and update ${data.exercises.length - toCreate} exercises`);
    return;
  }

  for (const entry of data.retag) {
    await setAttributes(idBySlug.get(entry.slugEn)!, entry.set);
  }

  for (const entry of data.exercises) {
    const fields = {
      name: entry.nameEn,
      nameEn: entry.nameEn,
      nameRo: entry.nameRo,
      description: entry.descriptionEn,
      descriptionEn: entry.descriptionEn,
      descriptionRo: entry.descriptionRo,
      introductionRo: entry.introductionRo,
      source: "cernega",
      ...(entry.image && { fullVideoImageUrl: entry.image.url, imageLicense: entry.image.license, imageAuthor: entry.image.author }),
    };
    const existingId = idBySlug.get(entry.slugEn);
    const exercise = existingId
      ? await prisma.exercise.update({ where: { id: existingId }, data: fields })
      : await prisma.exercise.create({ data: { ...fields, slug: entry.slugEn, slugEn: entry.slugEn } });

    await setAttributes(exercise.id, entry.attributes);
  }

  console.log(`Retagged: ${data.retag.length}, created: ${toCreate}, updated: ${data.exercises.length - toCreate}`);
  console.log(`Exercises in the database: ${await prisma.exercise.count()}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
