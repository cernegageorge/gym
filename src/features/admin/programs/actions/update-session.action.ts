"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { updateSession as saveSession, type SessionInput } from "@/server/programs/program-admin.service";

interface UpdateSessionData extends SessionInput {
  sessionId: string;
}

export async function updateSession(data: UpdateSessionData) {
  await requireAdmin("UNAUTHORIZED");

  const updatedSession = await saveSession(data);

  revalidatePath("/admin/programs");

  return updatedSession;
}
