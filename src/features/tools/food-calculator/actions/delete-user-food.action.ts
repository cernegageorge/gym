"use server";

import { z } from "zod";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { deleteUserFood } from "@/server/nutrition/user-food.service";

export const deleteUserFoodAction = authenticatedActionClient.schema(z.object({ id: z.string() })).action(async ({ parsedInput, ctx }) => {
  return deleteUserFood(ctx.user.id, parsedInput.id);
});
