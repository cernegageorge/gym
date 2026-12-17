/** Same pattern as KEY_PATTERN in brand/media-server/media.php. */
export const STORAGE_KEY_PATTERN = /^[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9-]{1,64}\.jpg$/;

/**
 * Each user's folder on the media server: the account name, then the id, which keeps it unique ("george-cernega-<id>").
 * The name is taken when the photo is uploaded; after a rename, new photos go to a new folder and old ones stay put.
 */
export function userFolder(userId: string, name: string) {
  const room = 64 - userId.length - 1;
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, Math.max(0, room))
    .replace(/-+$/, "");
  return slug ? `${slug}-${userId}` : userId;
}

/** A key is the user's if its folder is their id (older photos) or ends with "-<id>". */
export function ownsKey(userId: string, key: string) {
  if (!STORAGE_KEY_PATTERN.test(key)) return false;
  const folder = key.slice(0, key.indexOf("/"));
  return folder === userId || folder.endsWith(`-${userId}`);
}
