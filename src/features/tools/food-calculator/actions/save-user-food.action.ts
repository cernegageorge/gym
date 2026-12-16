"use server";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { saveUserFood, saveUserFoodSchema } from "@/server/nutrition/user-food.service";

export const saveUserFoodAction = authenticatedActionClient.schema(saveUserFoodSchema).action(async ({ parsedInput, ctx }) => {
  return saveUserFood(ctx.user.id, parsedInput);
});
