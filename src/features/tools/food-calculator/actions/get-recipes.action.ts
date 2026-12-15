"use server";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { getRecipesForUser } from "@/server/nutrition/recipe.service";

// Always the caller's own recipes: the user id comes from the session, never from the input.
export const getRecipesAction = authenticatedActionClient.action(async ({ ctx }) => {
  return getRecipesForUser(ctx.user.id);
});
