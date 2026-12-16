import { ProgramVisibility } from "@prisma/client";

import { prisma } from "@/server/db";

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

/** Distinct users with at least one workout since `since`. */
async function countActiveUsers(since: Date) {
  const rows = await prisma.workoutSession.groupBy({ by: ["userId"], where: { startedAt: { gte: since } } });
  return rows.length;
}

/** Totals for the admin dashboard; "7 days" and "30 days" count back from now. */
export async function getDashboardStats() {
  const week = daysAgo(7);
  const month = daysAgo(30);

  const [
    totalUsers,
    newUsersWeek,
    newUsersMonth,
    totalWorkouts,
    workoutsWeek,
    workoutsMonth,
    finishedWorkouts,
    activeUsersWeek,
    activeUsersMonth,
    enrollments,
    activeEnrollments,
    completedEnrollments,
    programsByVisibility,
    totalExercises,
    exercisesWithoutMedia,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: week } } }),
    prisma.user.count({ where: { createdAt: { gte: month } } }),
    prisma.workoutSession.count(),
    prisma.workoutSession.count({ where: { startedAt: { gte: week } } }),
    prisma.workoutSession.count({ where: { startedAt: { gte: month } } }),
    prisma.workoutSession.count({ where: { endedAt: { not: null } } }),
    countActiveUsers(week),
    countActiveUsers(month),
    prisma.userProgramEnrollment.count(),
    prisma.userProgramEnrollment.count({ where: { isActive: true, completedAt: null } }),
    prisma.userProgramEnrollment.count({ where: { completedAt: { not: null } } }),
    prisma.program.groupBy({ by: ["visibility"], _count: true }),
    prisma.exercise.count(),
    prisma.exercise.count({ where: { fullVideoImageUrl: null, fullVideoUrl: null } }),
  ]);

  const programs = Object.fromEntries(Object.values(ProgramVisibility).map((v) => [v, 0])) as Record<ProgramVisibility, number>;
  for (const row of programsByVisibility) programs[row.visibility] = row._count;

  return {
    users: {
      total: totalUsers,
      newWeek: newUsersWeek,
      newMonth: newUsersMonth,
      activeWeek: activeUsersWeek,
      activeMonth: activeUsersMonth,
    },
    workouts: { total: totalWorkouts, week: workoutsWeek, month: workoutsMonth, finished: finishedWorkouts },
    enrollments: { total: enrollments, active: activeEnrollments, completed: completedEnrollments },
    programs,
    exercises: { total: totalExercises, withoutMedia: exercisesWithoutMedia },
  };
}

/** Workouts started and accounts created per day over the last `days` days, Romanian time, oldest first. */
export async function getDailyActivity(days = 30) {
  const since = daysAgo(days - 1);
  since.setUTCHours(0, 0, 0, 0);

  const [workouts, signups] = await Promise.all([
    prisma.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT to_char(("startedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Bucharest', 'YYYY-MM-DD') AS day, count(*) AS count
      FROM workout_sessions WHERE "startedAt" >= ${since} GROUP BY 1`,
    prisma.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Bucharest', 'YYYY-MM-DD') AS day, count(*) AS count
      FROM "user" WHERE "createdAt" >= ${since} GROUP BY 1`,
  ]);

  const byDay = (rows: { day: string; count: bigint }[]) => new Map(rows.map((row) => [row.day, Number(row.count)]));
  const workoutsByDay = byDay(workouts);
  const signupsByDay = byDay(signups);
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" });

  return Array.from({ length: days }, (_, index) => {
    const day = format.format(new Date(Date.now() - (days - 1 - index) * DAY_MS));
    return { day, workouts: workoutsByDay.get(day) ?? 0, signups: signupsByDay.get(day) ?? 0 };
  });
}

/** The exercises done most often in workouts started over the last `days` days. */
export async function getTopExercises(days = 30, take = 8) {
  const rows = await prisma.workoutSessionExercise.groupBy({
    by: ["exerciseId"],
    where: { workoutSession: { startedAt: { gte: daysAgo(days) } } },
    _count: { exerciseId: true },
    orderBy: { _count: { exerciseId: "desc" } },
    take,
  });
  const exercises = await prisma.exercise.findMany({
    where: { id: { in: rows.map((row) => row.exerciseId) } },
    select: { id: true, nameRo: true, name: true, slugEn: true },
  });
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));

  return rows.map((row) => ({ ...byId.get(row.exerciseId), count: row._count.exerciseId }));
}

/** Programs with their enrollment counts, most followed first. */
export function getProgramEnrollmentCounts() {
  return prisma.program.findMany({
    select: { id: true, titleEn: true, visibility: true, _count: { select: { enrollments: true } } },
    orderBy: { enrollments: { _count: "desc" } },
  });
}

export function getRecentUsers(take = 6) {
  return prisma.user.findMany({
    select: { id: true, name: true, email: true, image: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export function getRecentWorkouts(take = 8) {
  return prisma.workoutSession.findMany({
    select: {
      id: true,
      startedAt: true,
      endedAt: true,
      duration: true,
      muscles: true,
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { exercises: true } },
    },
    orderBy: { startedAt: "desc" },
    take,
  });
}
