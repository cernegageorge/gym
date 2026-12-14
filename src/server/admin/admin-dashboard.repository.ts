import { prisma } from "@/server/db";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Totals for the admin dashboard; "recent" means the last 7 days. */
export async function getDashboardStats() {
  const weekAgo = new Date(Date.now() - WEEK_MS);

  const [totalUsers, totalWorkoutSessions, totalExercises, activeSubscriptions, recentUsers, recentWorkouts, totalPrograms] =
    await Promise.all([
      prisma.user.count(),
      prisma.workoutSession.count(),
      prisma.exercise.count(),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.workoutSession.count({ where: { startedAt: { gte: weekAgo } } }),
      prisma.program.count(),
    ]);

  return {
    totalUsers,
    totalWorkoutSessions,
    totalExercises,
    activeSubscriptions,
    recentUsers,
    recentWorkouts,
    totalPrograms,
  };
}
