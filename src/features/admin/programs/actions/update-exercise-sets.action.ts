"use server";

import { revalidatePath } from "next/cache";
import { WorkoutSetType, WorkoutSetUnit } from "@prisma/client";

import { requireAdmin } from "../lib/require-admin";

import { replaceExerciseSets } from "@/server/programs/program-admin.service";

interface SetData {
  id?: string;
  setIndex: number;
  types: WorkoutSetType[];
  valuesInt: number[];
  valuesSec: number[];
  units: WorkoutSetUnit[];
}

export async function updateExerciseSets(exerciseId: string, sets: SetData[]) {
  await requireAdmin();

  try {
    await replaceExerciseSets(exerciseId, sets);

    revalidatePath("/admin/programs");

    return { success: true };
  } catch (error) {
    console.error("Error updating exercise sets:", error);
    throw new Error("Erreur lors de la mise à jour des séries");
  }
}
