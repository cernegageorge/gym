"use server";

import { ProgramVisibility } from "@prisma/client";

import { ProgramWithStats, ProgramWithFullDetails } from "../types/program.types";
import { requireAdmin } from "../lib/require-admin";

import { getProgramWithFullDetails, listPrograms } from "@/server/programs/program-admin.service";

export async function getPrograms(visibility?: ProgramVisibility): Promise<ProgramWithStats[]> {
  await requireAdmin();

  return listPrograms(visibility);
}

export async function getProgramById(id: string): Promise<ProgramWithFullDetails | null> {
  await requireAdmin();

  return getProgramWithFullDetails(id);
}
