import dayjs from "dayjs";

import * as repo from "./leaderboard.repository";

import { TopWorkoutUser } from "@/features/leaderboard/models/types";
import { getDateRangeForPeriod, type LeaderboardPeriod } from "@/features/leaderboard/lib/utils";


const LIMIT_TOP_USERS = 20;

export async function getTopWorkoutUsers(period: LeaderboardPeriod): Promise<TopWorkoutUser[]> {
  const topUsers = await repo.findTopUsers(getDateRangeForPeriod(period), LIMIT_TOP_USERS);

  return topUsers
    .map((user) => {
      const totalWorkouts = user._count.WorkoutSession;
      const lastWorkout = user.WorkoutSession[0];
      const weeksSinceStart = Math.max(1, Math.ceil(dayjs().diff(dayjs(user.createdAt), "week", true)));

      return {
        userId: user.id,
        userName: user.name,
        userImage: user.image,
        totalWorkouts,
        lastWorkoutAt: lastWorkout?.endedAt || lastWorkout?.startedAt || null,
        averageWorkoutsPerWeek: Math.round((totalWorkouts / weeksSinceStart) * 10) / 10,
        memberSince: user.createdAt,
      };
    })
    .sort((a, b) => b.totalWorkouts - a.totalWorkouts);
}

export async function getUserPosition(userId: string, period: LeaderboardPeriod) {
  const range = getDateRangeForPeriod(period);

  const totalWorkouts = await repo.countUserSessions(userId, range);
  const totalUsers = await repo.countUsersWithSessions(range);
  const rankedUsers = await repo.findRankedUserIds(range);

  const position = rankedUsers.findIndex((user) => user.id === userId) + 1;

  return {
    // A user without a session in the period comes after everyone who has one.
    position: position || totalUsers + 1,
    totalWorkouts,
    totalUsers,
  };
}
