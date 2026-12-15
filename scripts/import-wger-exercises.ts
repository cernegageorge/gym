/**
 * Imports the approved wger exercises from brand/data/wger-exercises.json.
 *
 * Usage:
 *   pnpm import:wger                # database from .env
 *   pnpm import:wger:prod           # database from .env.production
 *   add -- --dry-run to only report what would change
 *
 * Source: https://wger.de (exercise texts and images under CC-BY-SA / CC0). Every exercise keeps its
 * source URL, licence and authors, which the exercise view shows as attribution.
 * Matches existing rows by sourceUrl (the stable wger id), so re-running updates instead of duplicating,
 * even when a name or slug changes.
 */
import path from "path";
import fs from "fs";

import { ExerciseAttributeNameEnum, ExerciseAttributeValueEnum, PrismaClient } from "@prisma/client";

interface WgerExercise {
  wgerId: number;
  nameEn: string;
  nameRo: string;
  slugEn: string;
  descriptionEn: string;
  attributes: Record<ExerciseAttributeNameEnum, ExerciseAttributeValueEnum[]>;
  image: { file: string; license: string; author: string | null } | null;
  source: string;
  sourceUrl: string;
  license: string;
  licenseAuthor: string | null;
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

async function main() {
  const file = path.join(process.cwd(), "brand", "data", "wger-exercises.json");
  const entries = JSON.parse(fs.readFileSync(file, "utf-8")) as WgerExercise[];

  const existing = await prisma.exercise.findMany({ where: { source: "wger" }, select: { id: true, sourceUrl: true } });
  const idBySourceUrl = new Map(existing.map((e) => [e.sourceUrl, e.id]));
  const toCreate = entries.filter((e) => !idBySourceUrl.has(e.sourceUrl)).length;

  if (dryRun) {
    console.log(`[dry run] would create ${toCreate} and update ${entries.length - toCreate} exercises`);
    return;
  }

  let done = 0;
  for (const entry of entries) {
    const data = {
      name: entry.nameEn,
      nameEn: entry.nameEn,
      nameRo: entry.nameRo,
      description: entry.descriptionEn,
      descriptionEn: entry.descriptionEn,
      fullVideoImageUrl: entry.image?.file ?? null,
      source: entry.source,
      sourceUrl: entry.sourceUrl,
      license: entry.license,
      licenseAuthor: entry.licenseAuthor,
      imageLicense: entry.image?.license ?? null,
      imageAuthor: entry.image?.author ?? null,
    };
    const existingId = idBySourceUrl.get(entry.sourceUrl);
    const exercise = existingId
      ? await prisma.exercise.update({ where: { id: existingId }, data: { ...data, slug: entry.slugEn, slugEn: entry.slugEn } })
      : await prisma.exercise.create({ data: { ...data, slug: entry.slugEn, slugEn: entry.slugEn } });

    const links: { exerciseId: string; attributeNameId: string; attributeValueId: string }[] = [];
    for (const [name, values] of Object.entries(entry.attributes) as [ExerciseAttributeNameEnum, ExerciseAttributeValueEnum[]][]) {
      for (const value of values) {
        const ids = await attributeIdsFor(name, value);
        links.push({ exerciseId: exercise.id, attributeNameId: ids.nameId, attributeValueId: ids.valueId });
      }
    }
    await prisma.$transaction([
      prisma.exerciseAttribute.deleteMany({ where: { exerciseId: exercise.id } }),
      prisma.exerciseAttribute.createMany({ data: links }),
    ]);

    done++;
    if (done % 50 === 0) console.log(`${done}/${entries.length}`);
  }

  console.log(`Created: ${toCreate}, updated: ${entries.length - toCreate}`);
  console.log(`Exercises in the database: ${await prisma.exercise.count()}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
