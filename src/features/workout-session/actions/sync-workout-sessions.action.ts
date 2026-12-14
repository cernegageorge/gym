"use server";

import { authenticatedActionClient } from "@/shared/api/safe-actions";
import { syncWorkoutSessionForUser, syncWorkoutSessionSchema } from "@/server/workout-sessions/workout-session.service";

export const syncWorkoutSessionAction = authenticatedActionClient
  .schema(syncWorkoutSessionSchema)
  .action(async ({ parsedInput, ctx }) => {
    try {
      return await syncWorkoutSessionForUser(parsedInput.session, ctx.user.id);
    } catch (error) {
      console.error("❌ Error syncing workout session:", error);
      return { serverError: "Failed to sync workout session" };
    }
  });
