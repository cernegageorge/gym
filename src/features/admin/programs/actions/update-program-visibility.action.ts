"use server";

import { revalidatePath } from "next/cache";
import { ProgramVisibility } from "@prisma/client";

import { requireAdmin } from "../lib/require-admin";

import { setProgramVisibility } from "@/server/programs/program-admin.service";

export async function updateProgramVisibility(programId: string, visibility: ProgramVisibility) {
  await requireAdmin();

  const updatedProgram = await setProgramVisibility(programId, visibility);

  revalidatePath("/admin/programs");
  revalidatePath(`/admin/programs/${programId}`);

  return updatedProgram;
}
