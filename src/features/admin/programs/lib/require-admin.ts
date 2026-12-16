import { headers } from "next/headers";
import { UserRole } from "@prisma/client";

import { auth } from "@/features/auth/lib/better-auth";

/** Throws `message` unless the current request comes from a signed-in admin. */
export async function requireAdmin(message = "Nu ai acces") {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user || session.user.role !== UserRole.admin) {
    throw new Error(message);
  }

  return { ...session, user: session.user };
}
