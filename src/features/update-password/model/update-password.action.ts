"use server";

import { mobileAuthenticatedActionClient } from "@/shared/api/mobile-safe-actions";
import { changePassword } from "@/server/users/user.service";
import { UpdatePasswordSchema } from "@/features/update-password/model/update-password.schema";

// Only the action is exported: a "use server" module makes every exported function callable from the browser.
export const updatePasswordAction = mobileAuthenticatedActionClient
  .schema(UpdatePasswordSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { confirmPassword, currentPassword, newPassword } = parsedInput;
    const { user } = ctx as { user: { id: string } };

    return changePassword(user.id, currentPassword, newPassword, confirmPassword);
  });
