"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { addSession, type SessionInput } from "@/server/programs/program-admin.service";

interface AddSessionData extends SessionInput {
  weekId: string;
  sessionNumber: number;
}

export async function addSessionToWeek(data: AddSessionData) {
  await requireAdmin();

  const programSession = await addSession(data);

  revalidatePath("/admin/programs");

  return programSession;
}
