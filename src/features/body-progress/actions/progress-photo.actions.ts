"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { confirmUpload, removePhoto, startUpload } from "@/server/progress-photos/progress-photo.service";
import { ServerError } from "@/server/errors";
import { auth } from "@/features/auth/lib/better-auth";

/** Errors come back as a result: production hides the message of a thrown error. */
async function asSignedInUser<T>(run: (userId: string) => Promise<T>): Promise<{ error?: string; data?: T }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return { error: "Trebuie să fii conectat." };
  try {
    return { data: await run(session.user.id) };
  } catch (error) {
    if (error instanceof ServerError) return { error: error.message };
    console.error("Progress photo action failed:", error);
    return { error: "Nu s-a putut face. Încearcă din nou." };
  }
}

export async function startPhotoUploadAction(consent: boolean) {
  return asSignedInUser((userId) => startUpload(userId, consent));
}

export async function confirmPhotoUploadAction(input: { key: string; takenAt: string; note?: string }) {
  const result = await asSignedInUser((userId) => confirmUpload(userId, input));
  revalidatePath("/profile/progress");
  return { error: result.error };
}

export async function deletePhotoAction(id: string) {
  const result = await asSignedInUser((userId) => removePhoto(userId, id));
  revalidatePath("/profile/progress");
  return { error: result.error };
}
