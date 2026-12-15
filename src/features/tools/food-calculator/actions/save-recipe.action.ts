"use server";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { saveRecipeForUser, saveRecipeSchema } from "@/server/nutrition/recipe.service";

export const saveRecipeAction = authenticatedActionClient.schema(saveRecipeSchema).action(async ({ parsedInput, ctx }) => {
  return saveRecipeForUser(ctx.user.id, parsedInput);
});
