import { prisma } from "@/server/db";

export interface PeriodRange {
  /** Undefined for all time. */
  startDate?: Date;
  endDate: Date;
}

const sessionsInPeriod = ({ startDate, endDate }: PeriodRange) =>
  startDate ? { startedAt: { gte: startDate, lte: endDate } } : {};

const usersWithSessionsInPeriod = (range: PeriodRange) => ({
  WorkoutSession: { some: sessionsInPeriod(range) },
});

const sessionCountInPeriod = (range: PeriodRange) => (range.startDate ? { where: sessionsInPeriod(range) } : true);

/** Users with at least one session in the period, by number of sessions (all time) descending, with their last session. */
export function findTopUsers(range: PeriodRange, take: number) {
  return prisma.user.findMany({
    where: usersWithSessionsInPeriod(range),
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      _count: { select: { WorkoutSession: sessionCountInPeriod(range) } },
      WorkoutSession: {
        where: range.startDate ? sessionsInPeriod(range) : undefined,
        select: { endedAt: true, startedAt: true },
        orderBy: { startedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { WorkoutSession: { _count: "desc" } },
    take,
  });
}

export function countUserSessions(userId: string, range: PeriodRange) {
  return prisma.workoutSession.count({
    where: { userId, ...sessionsInPeriod(range) },
  });
}

export function countUsersWithSessions(range: PeriodRange) {
  return prisma.user.count({ where: usersWithSessionsInPeriod(range) });
}

/** Ids of every user with a session in the period, in the same order as `findTopUsers`. */
export function findRankedUserIds(range: PeriodRange) {
  return prisma.user.findMany({
    where: usersWithSessionsInPeriod(range),
    select: { id: true, _count: { select: { WorkoutSession: sessionCountInPeriod(range) } } },
    orderBy: { WorkoutSession: { _count: "desc" } },
  });
}
