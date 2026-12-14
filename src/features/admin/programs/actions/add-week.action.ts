"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { addWeek, type WeekInput } from "@/server/programs/program-admin.service";

interface AddWeekData extends WeekInput {
  programId: string;
  weekNumber: number;
}

export async function addWeekToProgram(data: AddWeekData) {
  await requireAdmin();

  const week = await addWeek(data);

  revalidatePath("/admin/programs");

  return week;
}
