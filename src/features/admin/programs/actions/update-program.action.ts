"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { updateProgram as saveProgram, type ProgramInput } from "@/server/programs/program-admin.service";

interface UpdateProgramData extends ProgramInput {
  coaches: Array<{
    id: string;
    name: string;
    image: string;
    order: number;
  }>;
}

export async function updateProgram(programId: string, data: UpdateProgramData) {
  await requireAdmin();

  try {
    const updatedProgram = await saveProgram(programId, data);

    revalidatePath("/admin/programs");
    revalidatePath(`/admin/programs/${programId}/edit`);

    return updatedProgram;
  } catch (error) {
    console.error("Error updating program:", error);
    throw new Error("Erreur lors de la mise à jour du programme");
  }
}
