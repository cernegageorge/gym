"use server";

import { z } from "zod";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { replaceFavoriteExercises } from "@/server/exercises/exercise.service";

const syncFavoriteExercisesSchema = z.object({
  exerciseIds: z.array(z.string()),
});

export const syncFavoriteExercisesAction = authenticatedActionClient
  .schema(syncFavoriteExercisesSchema)
  .action(async ({ parsedInput, ctx }) => {
    try {
      await replaceFavoriteExercises(ctx.user.id, parsedInput.exerciseIds);

      return { success: true };
    } catch (error) {
      console.error("Error syncing favorite exercises:", error);
      throw new Error(`Failed to sync favorites: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  });
