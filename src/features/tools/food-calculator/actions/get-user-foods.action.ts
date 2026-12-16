"use server";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { getUserFoods } from "@/server/nutrition/user-food.service";

// Always the caller's own products: the user id comes from the session, never from the input.
export const getUserFoodsAction = authenticatedActionClient.action(async ({ ctx }) => {
  return getUserFoods(ctx.user.id);
});
