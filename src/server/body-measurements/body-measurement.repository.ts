import type { Prisma } from "@prisma/client";

import { prisma } from "@/server/db";


export function findMeasurements(userId: string) {
  return prisma.bodyMeasurement.findMany({ where: { userId }, orderBy: [{ measuredAt: "asc" }, { createdAt: "asc" }] });
}

export function createMeasurement(data: Prisma.BodyMeasurementUncheckedCreateInput) {
  return prisma.bodyMeasurement.create({ data });
}

/** Deletes only when the measurement belongs to `userId`; returns how many rows went. */
export async function deleteMeasurement(userId: string, id: string) {
  const { count } = await prisma.bodyMeasurement.deleteMany({ where: { id, userId } });
  return count;
}
