"use server";

import { getSitemapData as getPublishedSitemapData, type SitemapProgramData } from "@/server/programs/program-catalog.service";

export type { SitemapProgramData } from "@/server/programs/program-catalog.service";

export async function getSitemapData(): Promise<SitemapProgramData[]> {
  return getPublishedSitemapData();
}
