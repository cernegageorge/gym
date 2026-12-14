"use server";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { getFavoriteExercises as getFavorites } from "@/server/exercises/exercise.service";

export const getFavoriteExercises = authenticatedActionClient.action(async ({ ctx }) => {
  try {
    return { success: true, favorites: await getFavorites(ctx.user.id) };
  } catch (error) {
    console.error("Error getting favorite exercises:", error);
    throw new Error(`Failed to get favorites: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
});
