"use server";

import { z } from "zod";
import { ExerciseAttributeValueEnum } from "@prisma/client";

import { actionClient } from "@/shared/api/safe-actions";
import { getExercisesByMuscleGroup } from "@/server/exercises/exercise.service";

const getExercisesByMuscleSchema = z.object({
  equipment: z.array(z.nativeEnum(ExerciseAttributeValueEnum)),
});

export const getExercisesByMuscleAction = actionClient.schema(getExercisesByMuscleSchema).action(async ({ parsedInput }) => {
  try {
    return await getExercisesByMuscleGroup(parsedInput.equipment);
  } catch (error) {
    console.error("Error fetching exercises by muscle:", error);
    throw new Error("Error fetching exercises by muscle");
  }
});
