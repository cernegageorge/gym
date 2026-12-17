import { createHmac } from "node:crypto";

import { env } from "@/env";

export type MediaAction = "put" | "get" | "thumb" | "exists" | "delete";

/** Same pattern as KEY_PATTERN in brand/media-server/media.php. */
export const STORAGE_KEY_PATTERN = /^[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9-]{1,64}\.jpg$/;

export function isMediaConfigured() {
  return Boolean(env.MEDIA_URL && env.MEDIA_SECRET);
}

/** A link to the media server, valid for `seconds`, signed as media.php checks it. */
export function signedMediaUrl(action: MediaAction, key: string, seconds: number) {
  if (!env.MEDIA_URL || !env.MEDIA_SECRET) throw new Error("MEDIA_URL and MEDIA_SECRET are not set");
  const expires = String(Math.floor(Date.now() / 1000) + seconds);
  const signature = createHmac("sha256", env.MEDIA_SECRET).update(`${action}\n${key}\n${expires}`).digest("hex");
  const url = new URL(env.MEDIA_URL);
  url.search = new URLSearchParams({ a: action, k: key, e: expires, s: signature }).toString();
  return url.toString();
}
