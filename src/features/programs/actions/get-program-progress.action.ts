"use server";

import { headers } from "next/headers";

import { getProgramProgress as getProgress } from "@/server/programs/program-enrollment.service";
import { auth } from "@/features/auth/lib/better-auth";

export async function getProgramProgress(programId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return null;
  }

  const userId = session.user?.id;

  if (!userId) {
    throw new Error("User not found");
  }

  return getProgress(userId, programId);
}
