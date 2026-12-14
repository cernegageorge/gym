import type { Prisma } from "@prisma/client";

import { prisma } from "@/server/db";


/** The user's sessions of one exercise in a date range, oldest first, with their completed sets matching `setsWhere`. */
export function findUserExerciseSets(
  userId: string,
  exerciseId: string,
  range: { startDate: Date; endDate: Date },
  setsWhere: Prisma.WorkoutSetWhereInput = {},
) {
  return prisma.workoutSessionExercise.findMany({
    where: {
      exerciseId,
      workoutSession: {
        userId,
        startedAt: { gte: range.startDate, lte: range.endDate },
      },
    },
    include: {
      workoutSession: { select: { startedAt: true } },
      sets: {
        where: { completed: true, ...setsWhere },
        orderBy: { setIndex: "asc" },
      },
    },
    orderBy: { workoutSession: { startedAt: "asc" } },
  });
}
