"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { updateWeek as saveWeek, type WeekInput } from "@/server/programs/program-admin.service";

export async function updateWeek(weekId: string, data: WeekInput) {
  await requireAdmin();

  try {
    const updatedWeek = await saveWeek(weekId, data);

    revalidatePath("/admin/programs");

    return updatedWeek;
  } catch (error) {
    console.error("Error updating week:", error);
    throw new Error("Erreur lors de la mise à jour de la semaine");
  }
}
