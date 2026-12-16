import { Prisma, UserRole } from "@prisma/client";

import { prisma } from "@/server/db";

export type AdminUserSort = "newest" | "oldest" | "name" | "workouts";

export interface AdminUserQuery {
  search?: string;
  role?: UserRole;
  page: number;
  pageSize: number;
  sort: AdminUserSort;
}

const ORDER_BY: Record<AdminUserSort, Prisma.UserOrderByWithRelationInput> = {
  newest: { createdAt: "desc" },
  oldest: { createdAt: "asc" },
  name: { name: "asc" },
  workouts: { WorkoutSession: { _count: "desc" } },
};

function whereFor({ search, role }: Pick<AdminUserQuery, "search" | "role">): Prisma.UserWhereInput {
  const term = search?.trim();
  return {
    ...(role && { role }),
    ...(term && {
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { email: { contains: term, mode: "insensitive" } },
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
      ],
    }),
  };
}

/** One page of users with their workout and program counts and the date of their last workout. */
export async function listUsers(query: AdminUserQuery) {
  const where = whereFor(query);
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        banned: true,
        emailVerified: true,
        createdAt: true,
        _count: { select: { WorkoutSession: true, programEnrollments: true } },
      },
      orderBy: [ORDER_BY[query.sort], { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  const lastWorkouts = await prisma.workoutSession.groupBy({
    by: ["userId"],
    where: { userId: { in: users.map((user) => user.id) } },
    _max: { startedAt: true },
  });
  const lastWorkoutByUser = new Map(lastWorkouts.map((row) => [row.userId, row._max.startedAt]));

  return {
    total,
    users: users.map((user) => ({ ...user, lastWorkoutAt: lastWorkoutByUser.get(user.id) ?? null })),
  };
}

/** Every user matching the filters, for the CSV export. */
export async function listUsersForExport(query: Pick<AdminUserQuery, "search" | "role">) {
  const where = whereFor(query);
  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      emailVerified: true,
      createdAt: true,
      accounts: { select: { providerId: true } },
      _count: { select: { WorkoutSession: true, programEnrollments: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const lastWorkouts = await prisma.workoutSession.groupBy({ by: ["userId"], where: { user: where }, _max: { startedAt: true } });
  const lastWorkoutByUser = new Map(lastWorkouts.map((row) => [row.userId, row._max.startedAt]));

  return users.map((user) => ({ ...user, lastWorkoutAt: lastWorkoutByUser.get(user.id) ?? null }));
}

/** A user's profile and account data, without tokens or password hashes. */
export function findUserProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      emailVerified: true,
      image: true,
      role: true,
      banned: true,
      banReason: true,
      banExpires: true,
      createdAt: true,
      updatedAt: true,
      onboardingPreferences: true,
      accounts: { select: { providerId: true, createdAt: true } },
      sessions: { select: { createdAt: true, updatedAt: true, expiresAt: true, userAgent: true }, orderBy: { updatedAt: "desc" }, take: 5 },
      _count: {
        select: { WorkoutSession: true, programEnrollments: true, FavoriteExercises: true, Recipes: true, Foods: true, feedbacks: true },
      },
    },
  });
}

export interface UserWorkoutTotals {
  finished: number;
  totalSeconds: number;
  totalSets: number;
  completedSets: number;
  firstAt: Date | null;
  lastAt: Date | null;
}

export async function findUserWorkoutTotals(userId: string): Promise<UserWorkoutTotals> {
  const [finished, aggregate, totalSets, completedSets] = await Promise.all([
    prisma.workoutSession.count({ where: { userId, endedAt: { not: null } } }),
    prisma.workoutSession.aggregate({ where: { userId }, _sum: { duration: true }, _min: { startedAt: true }, _max: { startedAt: true } }),
    prisma.workoutSet.count({ where: { workoutSessionExercise: { workoutSession: { userId } } } }),
    prisma.workoutSet.count({ where: { completed: true, workoutSessionExercise: { workoutSession: { userId } } } }),
  ]);

  return {
    finished,
    totalSeconds: aggregate._sum.duration ?? 0,
    totalSets,
    completedSets,
    firstAt: aggregate._min.startedAt,
    lastAt: aggregate._max.startedAt,
  };
}

/** One page of a user's workouts, newest first, with every exercise and set. */
export function findUserWorkouts(userId: string, page: number, pageSize: number) {
  return prisma.workoutSession.findMany({
    where: { userId },
    select: {
      id: true,
      startedAt: true,
      endedAt: true,
      duration: true,
      muscles: true,
      rating: true,
      ratingComment: true,
      userSessionProgress: {
        select: { session: { select: { titleEn: true, week: { select: { weekNumber: true, program: { select: { titleEn: true } } } } } } },
      },
      exercises: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          exercise: { select: { id: true, nameRo: true, name: true, slugEn: true } },
          sets: {
            orderBy: { setIndex: "asc" },
            select: { id: true, setIndex: true, types: true, valuesInt: true, valuesSec: true, units: true, completed: true },
          },
        },
      },
    },
    orderBy: { startedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
}

/** A user's program enrollments with the program's size, to show progress. */
export function findUserEnrollments(userId: string) {
  return prisma.userProgramEnrollment.findMany({
    where: { userId },
    select: {
      id: true,
      enrolledAt: true,
      currentWeek: true,
      currentSession: true,
      completedSessions: true,
      isActive: true,
      completedAt: true,
      program: { select: { id: true, titleEn: true, slugEn: true, durationWeeks: true, sessionsPerWeek: true } },
    },
    orderBy: { enrolledAt: "desc" },
  });
}

export function findUserFavoriteExercises(userId: string) {
  return prisma.userFavoriteExercise.findMany({
    where: { userId },
    select: { exercise: { select: { id: true, nameRo: true, name: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

/** The exercises a user did most often, with how many workouts each appears in. */
export async function findUserTopExercises(userId: string, take = 8) {
  const rows = await prisma.workoutSessionExercise.groupBy({
    by: ["exerciseId"],
    where: { workoutSession: { userId } },
    _count: { exerciseId: true },
    orderBy: { _count: { exerciseId: "desc" } },
    take,
  });
  const exercises = await prisma.exercise.findMany({
    where: { id: { in: rows.map((row) => row.exerciseId) } },
    select: { id: true, nameRo: true, name: true },
  });
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));

  return rows.map((row) => ({ ...byId.get(row.exerciseId), count: row._count.exerciseId }));
}
