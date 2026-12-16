"use server";

import { revalidatePath } from "next/cache";
import { ProgramVisibility } from "@prisma/client";

import { requireAdmin } from "../lib/require-admin";

import { setProgramVisibility } from "@/server/programs/program-admin.service";
import { ServerError } from "@/server/errors";

/** Returns the error instead of throwing it: production hides the message of a thrown error. */
export async function updateProgramVisibility(programId: string, visibility: ProgramVisibility): Promise<{ error?: string }> {
  await requireAdmin();
  if (!Object.values(ProgramVisibility).includes(visibility)) return { error: "Stare necunoscută." };

  try {
    await setProgramVisibility(programId, visibility);
  } catch (error) {
    if (error instanceof ServerError) return { error: error.message };
    throw error;
  }

  revalidatePath("/admin/programs");
  revalidatePath(`/admin/programs/${programId}`);
  revalidatePath("/programs");
  return {};
}
