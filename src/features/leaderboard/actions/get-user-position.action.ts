"use server";

import { z } from "zod";

import { actionClient } from "@/shared/api/safe-actions";
import { getUserPosition } from "@/server/leaderboard/leaderboard.service";

const inputSchema = z.object({
  userId: z.string(),
  period: z.enum(["all-time", "weekly", "monthly"]).default("all-time"),
});

export const getUserPositionAction = actionClient.schema(inputSchema).action(async ({ parsedInput }) => {
  try {
    return await getUserPosition(parsedInput.userId, parsedInput.period);
  } catch (error) {
    console.error("Error fetching user position:", error);
    throw new Error("Failed to fetch user position");
  }
});
