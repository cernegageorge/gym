"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { ServerError } from "@/server/errors";
import { addMeasurement, removeMeasurement, type MeasurementInput } from "@/server/body-measurements/body-measurement.service";
import { auth } from "@/features/auth/lib/better-auth";

type Result = { error?: string };

/** Errors come back as a result: production hides the message of a thrown error. */
async function asSignedInUser(run: (userId: string) => Promise<unknown>): Promise<Result> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return { error: "Trebuie să fii conectat." };
  try {
    await run(session.user.id);
  } catch (error) {
    if (error instanceof ServerError) return { error: error.message };
    console.error("Body measurement action failed:", error);
    return { error: "Nu s-a putut salva. Încearcă din nou." };
  }
  revalidatePath("/profile/progress");
  return {};
}

export async function addMeasurementAction(input: MeasurementInput) {
  return asSignedInUser((userId) => addMeasurement(userId, input));
}

export async function deleteMeasurementAction(id: string) {
  return asSignedInUser((userId) => removeMeasurement(userId, id));
}
