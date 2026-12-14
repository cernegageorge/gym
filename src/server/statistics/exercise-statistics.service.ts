
import { findUserExerciseSets } from "./exercise-statistics.repository";
import {
  computeOneRepMaxProgression,
  computeWeeklyVolume,
  computeWeightProgression,
  timeframeDateRange,
  type StatisticsTimeframe,
} from "./exercise-statistics";

import { OneRepMaxResponse, VolumeResponse, WeightProgressionResponse } from "@/shared/types/statistics.types";

export async function getOneRepMaxProgression(userId: string, exerciseId: string, timeframe: StatisticsTimeframe): Promise<OneRepMaxResponse> {
  const rows = await findUserExerciseSets(userId, exerciseId, timeframeDateRange(timeframe), {
    types: { hasEvery: ["WEIGHT", "REPS"] },
  });
  const data = computeOneRepMaxProgression(rows);

  return {
    exerciseId,
    timeframe,
    formula: "Lombardi",
    formulaDescription: "1RM = Weight × (1 + (Reps ÷ 30))",
    data,
    count: data.length,
  };
}

export async function getWeightProgression(
  userId: string,
  exerciseId: string,
  timeframe: StatisticsTimeframe,
): Promise<WeightProgressionResponse> {
  const rows = await findUserExerciseSets(userId, exerciseId, timeframeDateRange(timeframe), { types: { has: "WEIGHT" } });
  const data = computeWeightProgression(rows);

  return { exerciseId, timeframe, data, count: data.length };
}

export async function getWeeklyVolume(userId: string, exerciseId: string, timeframe: StatisticsTimeframe): Promise<VolumeResponse> {
  const rows = await findUserExerciseSets(userId, exerciseId, timeframeDateRange(timeframe));
  const data = computeWeeklyVolume(rows);

  return {
    exerciseId,
    timeframe,
    data,
    count: data.length,
    calculationNote: "Volume = sets × reps × weight (or reps for bodyweight, or seconds for time-based)",
  };
}
