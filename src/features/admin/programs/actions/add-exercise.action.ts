"use server";

import { revalidatePath } from "next/cache";

import { ExerciseWithAttributes } from "../types/program.types";
import { requireAdmin } from "../lib/require-admin";

import { addExerciseToSession as addExercise, searchExercises, type SuggestedSetInput } from "@/server/programs/program-admin.service";

interface AddExerciseData {
  sessionId: string;
  exerciseId: string;
  order: number;
  instructions: string;
  instructionsEn: string;
  suggestedSets: SuggestedSetInput[];
}

export async function addExerciseToSession(data: AddExerciseData) {
  await requireAdmin();

  const programSessionExercise = await addExercise(data);

  revalidatePath("/admin/programs");

  return programSessionExercise;
}

export async function getExercises(search?: string): Promise<ExerciseWithAttributes[]> {
  await requireAdmin();

  return searchExercises(search);
}
