"use server";

import { z } from "zod";

import { actionClient } from "@/shared/api/safe-actions";
import { getTopWorkoutUsers } from "@/server/leaderboard/leaderboard.service";

export type LeaderboardPeriod = "all-time" | "weekly" | "monthly";

const inputSchema = z.object({
  period: z.enum(["all-time", "weekly", "monthly"]).default("all-time"),
});

export const getTopWorkoutUsersAction = actionClient.schema(inputSchema).action(async ({ parsedInput }) => {
  try {
    return await getTopWorkoutUsers(parsedInput.period);
  } catch (error) {
    console.error("Error fetching top workout users:", error);
    throw new Error("Failed to fetch top workout users");
  }
});
