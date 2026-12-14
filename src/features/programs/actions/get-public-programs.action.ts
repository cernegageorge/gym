"use server";

import { getPublicPrograms as getPublishedPrograms, type PublicProgram } from "@/server/programs/program-catalog.service";

export type { PublicProgram } from "@/server/programs/program-catalog.service";

export async function getPublicPrograms(): Promise<PublicProgram[]> {
  return getPublishedPrograms();
}
