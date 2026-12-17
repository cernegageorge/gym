import { prisma } from "@/server/db";

export function findPhotos(userId: string) {
  return prisma.progressPhoto.findMany({ where: { userId }, orderBy: [{ takenAt: "desc" }, { createdAt: "desc" }] });
}

export function countPhotos(userId: string) {
  return prisma.progressPhoto.count({ where: { userId } });
}

export function findPhoto(userId: string, id: string) {
  return prisma.progressPhoto.findFirst({ where: { id, userId } });
}

export function createPhoto(data: { userId: string; storageKey: string; takenAt: Date; note: string | null }) {
  return prisma.progressPhoto.create({ data });
}

export function deletePhoto(id: string) {
  return prisma.progressPhoto.delete({ where: { id } });
}

export async function findUserName(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  return user?.name ?? "";
}

export async function findPhotoConsent(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { progressPhotoConsentAt: true } });
  return user?.progressPhotoConsentAt ?? null;
}

export function savePhotoConsent(userId: string) {
  return prisma.user.update({ where: { id: userId }, data: { progressPhotoConsentAt: new Date() } });
}
