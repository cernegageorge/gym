import { prisma } from "@/server/db";

type UpsertArgs = Parameters<typeof prisma.workoutSession.upsert>[0];

const exerciseWithAttributes = {
  include: { attributes: { include: { attributeName: true, attributeValue: true } } },
} as const;

export function findSessionOwner(sessionId: string) {
  return prisma.workoutSession.findUnique({
    where: { id: sessionId },
    select: { userId: true },
  });
}

export function findExistingExerciseIds(exerciseIds: string[]) {
  return prisma.exercise.findMany({
    where: { id: { in: exerciseIds } },
    select: { id: true },
  });
}

export function upsertSession(
  sessionId: string,
  create: UpsertArgs["create"],
  update: UpsertArgs["update"],
) {
  return prisma.workoutSession.upsert({
    where: { id: sessionId },
    create,
    update,
  });
}

/** Deletes the session only if it belongs to the user. Returns how many rows went (0 or 1). */
export async function deleteUserSession(sessionId: string, userId: string) {
  const { count } = await prisma.workoutSession.deleteMany({
    where: { id: sessionId, userId },
  });

  return count;
}

export function findUserSessions(userId: string) {
  return prisma.workoutSession.findMany({
    where: { userId },
    include: {
      exercises: {
        include: { exercise: exerciseWithAttributes, sets: true },
      },
    },
    orderBy: { startedAt: "desc" },
  });
}

export function findUserSession(sessionId: string, userId: string) {
  return prisma.workoutSession.findFirst({
    where: { id: sessionId, userId },
  });
}

export function findUserSessionWithSets(sessionId: string, userId: string) {
  return prisma.workoutSession.findFirst({
    where: { id: sessionId, userId },
    include: {
      exercises: {
        include: {
          exercise: {
            select: {
              name: true,
              nameEn: true,
              nameRo: true,
              attributes: { include: { attributeName: true, attributeValue: true } },
            },
          },
          sets: true,
        },
        orderBy: { order: "asc" },
      },
    },
  });
}

export function updateSessionRating(sessionId: string, data: { rating?: number; ratingComment?: string | null }) {
  return prisma.workoutSession.update({
    where: { id: sessionId },
    data,
  });
}
