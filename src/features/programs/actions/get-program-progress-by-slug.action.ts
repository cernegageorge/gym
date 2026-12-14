"use server";

import { headers } from "next/headers";

import { getProgramProgressBySlug as getProgressBySlug } from "@/server/programs/program-enrollment.service";
import { isServerError } from "@/server/errors";
import { auth } from "@/features/auth/lib/better-auth";

export async function getProgramProgressBySlug(slug: string) {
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

  try {
    return await getProgressBySlug(userId, slug);
  } catch (error) {
    // An unknown program simply has no progress.
    if (isServerError(error) && error.code === "NOT_FOUND") {
      return null;
    }
    throw error;
  }
}
