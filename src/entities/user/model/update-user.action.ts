"use server";

import { revalidatePath } from "next/cache";

import { mobileAuthenticatedActionClient } from "@/shared/api/mobile-safe-actions";
import { updateUserProfile } from "@/server/users/user.service";
import { updateUserSchema } from "@/entities/user/schemas/update-user.schema";

export const updateUserAction = mobileAuthenticatedActionClient.schema(updateUserSchema).action(async ({ parsedInput, ctx }) => {
  const { user } = ctx as { user: any };

  if (!user) {
    throw new Error("Unauthenticated");
  }

  const { locale, firstName, lastName, image, revalidatePath: path } = parsedInput;

  await updateUserProfile(user.id, { locale, firstName, lastName, image });

  // Revalidate path if provided
  if (path) {
    revalidatePath(path);
  }

  return { success: true };
});
