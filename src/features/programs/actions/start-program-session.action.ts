"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { startProgramSession as startSession } from "@/server/programs/program-enrollment.service";
import { auth } from "@/features/auth/lib/better-auth";

export async function startProgramSession(enrollmentId: string, sessionId: string) {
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

  const { programSlug, ...result } = await startSession(userId, enrollmentId, sessionId);

  if (result.isNew) {
    revalidatePath(`/programs/${programSlug}`);
  }

  return result;
}
