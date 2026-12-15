"use server";

import { z } from "zod";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { deleteRecipeForUser } from "@/server/nutrition/recipe.service";

export const deleteRecipeAction = authenticatedActionClient.schema(z.object({ id: z.string() })).action(async ({ parsedInput, ctx }) => {
  return deleteRecipeForUser(ctx.user.id, parsedInput.id);
});
