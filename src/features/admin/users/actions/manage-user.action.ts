"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";

import { auth } from "@/features/auth/lib/better-auth";
import { requireAdmin } from "@/features/admin/programs/lib/require-admin";

type Result = { error?: string };

/**
 * Runs `change` on another user's account and refreshes the admin pages. Errors come back as a result:
 * production hides the message of a thrown error.
 */
async function onOtherUser(userId: string, change: (requestHeaders: Headers) => Promise<unknown>): Promise<Result> {
  const session = await requireAdmin("Doar un administrator poate face asta.");
  // An admin could lock themselves out.
  if (session.user.id === userId) return { error: "Nu poți face asta pe propriul cont." };

  try {
    await change(await headers());
  } catch (error) {
    console.error("Admin user action failed:", error);
    return { error: "Acțiunea nu a reușit. Încearcă din nou." };
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  return {};
}

export async function setUserRoleAction(userId: string, role: UserRole): Promise<Result> {
  if (role !== UserRole.admin && role !== UserRole.user) return { error: "Rol necunoscut." };
  return onOtherUser(userId, (requestHeaders) => auth.api.setRole({ body: { userId, role }, headers: requestHeaders }));
}

/** Blocks sign-in and ends the user's open sessions. */
export async function banUserAction(userId: string, reason: string): Promise<Result> {
  return onOtherUser(userId, (requestHeaders) =>
    auth.api.banUser({ body: { userId, banReason: reason.trim().slice(0, 200) || undefined }, headers: requestHeaders }),
  );
}

export async function unbanUserAction(userId: string): Promise<Result> {
  return onOtherUser(userId, (requestHeaders) => auth.api.unbanUser({ body: { userId }, headers: requestHeaders }));
}
