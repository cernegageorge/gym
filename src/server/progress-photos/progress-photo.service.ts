import { randomUUID } from "node:crypto";

import { ownsKey, userFolder } from "./storage-key";
import * as repo from "./progress-photo.repository";
import { isMediaConfigured, signedMediaUrl, STORAGE_KEY_PATTERN } from "./media-signing";

import { ServerError } from "@/server/errors";

const MAX_PHOTOS = 200;
const VIEW_SECONDS = 60 * 60;
const UPLOAD_SECONDS = 10 * 60;

export interface ProgressPhotoView {
  id: string;
  takenAt: string;
  note: string | null;
  url: string;
  thumbUrl: string;
}

function assertConfigured() {
  if (!isMediaConfigured()) throw new ServerError("BAD_REQUEST", "Pozele nu sunt disponibile încă.");
}

/** The user's photos, newest first, each with a link valid for an hour. */
export async function listPhotos(userId: string): Promise<ProgressPhotoView[]> {
  if (!isMediaConfigured()) return [];
  const photos = await repo.findPhotos(userId);
  return photos.map((photo) => ({
    id: photo.id,
    takenAt: photo.takenAt.toISOString().slice(0, 10),
    note: photo.note,
    url: signedMediaUrl("get", photo.storageKey, VIEW_SECONDS),
    thumbUrl: signedMediaUrl("thumb", photo.storageKey, VIEW_SECONDS),
  }));
}

export async function getPhotoSettings(userId: string) {
  return { enabled: isMediaConfigured(), hasConsent: (await repo.findPhotoConsent(userId)) !== null };
}

/** Records consent the first time, then returns a link the browser uploads one photo to. */
export async function startUpload(userId: string, consent: boolean) {
  assertConfigured();
  if (!(await repo.findPhotoConsent(userId))) {
    if (!consent) throw new ServerError("BAD_REQUEST", "Bifează acordul pentru păstrarea pozelor.");
    await repo.savePhotoConsent(userId);
  }
  if ((await repo.countPhotos(userId)) >= MAX_PHOTOS) {
    throw new ServerError("BAD_REQUEST", `Poți păstra cel mult ${MAX_PHOTOS} de poze. Șterge câteva mai vechi.`);
  }
  const key = `${userFolder(userId, await repo.findUserName(userId))}/${randomUUID()}.jpg`;
  if (!STORAGE_KEY_PATTERN.test(key)) throw new ServerError("BAD_REQUEST", "Contul nu poate încărca poze.");
  return { key, uploadUrl: signedMediaUrl("put", key, UPLOAD_SECONDS) };
}

/** Saves the photo once the media server confirms it holds the file. */
export async function confirmUpload(userId: string, input: { key: string; takenAt: string; note?: string }) {
  assertConfigured();
  if (!ownsKey(userId, input.key)) {
    throw new ServerError("BAD_REQUEST", "Poza nu îți aparține.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.takenAt)) throw new ServerError("BAD_REQUEST", "Data nu e validă.");
  const takenAt = new Date(`${input.takenAt}T00:00:00Z`);
  if (Number.isNaN(takenAt.getTime()) || takenAt.getTime() > Date.now() + 24 * 3600 * 1000) {
    throw new ServerError("BAD_REQUEST", "Data nu poate fi în viitor.");
  }
  const response = await fetch(signedMediaUrl("exists", input.key, 60), { cache: "no-store" });
  if (response.status !== 200) throw new ServerError("BAD_REQUEST", "Poza nu a ajuns pe server. Încearcă din nou.");

  const note = input.note?.trim().slice(0, 500) || null;
  await repo.createPhoto({ userId, storageKey: input.key, takenAt, note });
}

/** Deletes the file first, so a photo is never left on the server without a row pointing to it. */
export async function removePhoto(userId: string, id: string) {
  assertConfigured();
  const photo = await repo.findPhoto(userId, id);
  if (!photo) throw new ServerError("NOT_FOUND", "Poza nu a fost găsită.");
  const response = await fetch(signedMediaUrl("delete", photo.storageKey, 60), { method: "POST", cache: "no-store" });
  if (!response.ok) throw new ServerError("BAD_REQUEST", "Nu am putut șterge poza de pe server. Încearcă din nou.");
  await repo.deletePhoto(photo.id);
}
