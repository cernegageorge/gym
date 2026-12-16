/**
 * Links exercise videos from wger (https://wger.de, CC-BY-SA 4.0) listed in brand/data/wger-videos.json to the
 * exercises they show. The videos stay on wger.de: only their address and attribution are stored.
 *
 * Usage:
 *   pnpm import:wger-videos          # database from .env
 *   pnpm import:wger-videos:prod     # database from .env.production
 *   add -- --dry-run to only report what would change
 *
 * Needs the migration that adds videoLicense, videoAuthor and videoSourceUrl to exercises.
 * An exercise that already has a video (a YouTube one, for example) keeps it.
 */
import path from "path";
import fs from "fs";

import { PrismaClient } from "@prisma/client";

interface WgerVideo {
  slugEn: string;
  video: string;
  author: string;
  license: string;
  sourceUrl: string;
}

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

async function main() {
  const file = path.join(process.cwd(), "brand", "data", "wger-videos.json");
  const videos = JSON.parse(fs.readFileSync(file, "utf-8")) as WgerVideo[];

  const exercises = await prisma.exercise.findMany({
    where: { slugEn: { in: videos.map((entry) => entry.slugEn) } },
    select: { id: true, slugEn: true, fullVideoUrl: true },
  });
  const bySlug = new Map(exercises.map((exercise) => [exercise.slugEn, exercise]));

  const missing = videos.filter((entry) => !bySlug.has(entry.slugEn)).map((entry) => entry.slugEn);
  if (missing.length > 0) throw new Error(`Exercises missing from the database: ${missing.join(", ")}`);

  const toLink = videos.filter((entry) => {
    const current = bySlug.get(entry.slugEn)!.fullVideoUrl;
    return !current || current === entry.video;
  });
  const kept = videos.length - toLink.length;

  if (dryRun) {
    console.log(`[dry run] would link ${toLink.length} videos, keep ${kept} existing videos`);
    return;
  }

  for (const entry of toLink) {
    await prisma.exercise.update({
      where: { id: bySlug.get(entry.slugEn)!.id },
      data: { fullVideoUrl: entry.video, videoLicense: entry.license, videoAuthor: entry.author, videoSourceUrl: entry.sourceUrl },
    });
  }

  console.log(`Linked: ${toLink.length}, kept existing video: ${kept}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
