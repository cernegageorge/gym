"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { deleteProgram as removeProgram } from "@/server/programs/program-admin.service";

export async function deleteProgram(programId: string) {
  await requireAdmin();

  await removeProgram(programId);

  revalidatePath("/admin/programs");

  return { success: true };
}
