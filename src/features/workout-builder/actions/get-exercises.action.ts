"use server";

import { getExercisesSchema } from "../schema/get-exercises.schema";

import { actionClient } from "@/shared/api/safe-actions";
import { generateExercisesForMuscles } from "@/server/exercises/exercise.service";

export const getExercisesAction = actionClient.schema(getExercisesSchema).action(async ({ parsedInput }) => {
  const { equipment, muscles, limit } = parsedInput;

  try {
    return await generateExercisesForMuscles(equipment, muscles, limit);
  } catch (error) {
    console.error("Error fetching exercises:", error);
    throw new Error("Error fetching exercises");
  }
});
