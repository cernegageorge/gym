"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { completeProgramSession as completeSession } from "@/server/programs/program-enrollment.service";
import { auth } from "@/features/auth/lib/better-auth";

export async function completeProgramSession(sessionProgressId: string, workoutSessionId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const userId = session.user?.id;

  if (!userId) {
    throw new Error("User not found");
  }

  const { programSlug, ...result } = await completeSession(userId, sessionProgressId, workoutSessionId);

  revalidatePath(`/programs/${programSlug}`);

  return result;
}
