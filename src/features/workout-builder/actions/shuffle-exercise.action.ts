"use server";

import { z } from "zod";
import { ExerciseAttributeValueEnum } from "@prisma/client";

import { actionClient } from "@/shared/api/safe-actions";
import { findAlternativeExercise } from "@/server/exercises/exercise.service";

const shuffleExerciseSchema = z.object({
  muscle: z.nativeEnum(ExerciseAttributeValueEnum),
  equipment: z.array(z.nativeEnum(ExerciseAttributeValueEnum)),
  excludeExerciseIds: z.array(z.string()),
});

export const shuffleExerciseAction = actionClient.schema(shuffleExerciseSchema).action(async ({ parsedInput }) => {
  const { muscle, equipment, excludeExerciseIds } = parsedInput;

  try {
    const exercise = await findAlternativeExercise(muscle, equipment, excludeExerciseIds);

    if (!exercise) {
      return { serverError: "No alternative exercises found" };
    }

    return { exercise };
  } catch (error) {
    console.error("Error shuffling exercise:", error);
    return { serverError: "Failed to shuffle exercise" };
  }
});
