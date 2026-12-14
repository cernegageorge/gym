"use server";

import { getPublishedProgramDetail, type ProgramDetail } from "@/server/programs/program-catalog.service";

export type { ProgramDetail } from "@/server/programs/program-catalog.service";

export async function getProgramBySlug(slug: string): Promise<ProgramDetail | null> {
  return getPublishedProgramDetail(slug);
}
