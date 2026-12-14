import { z } from "zod";

import { convertWeight } from "@/shared/lib/weight-conversion";
import { STATISTICS_TIMEFRAMES, TIMEFRAME_DAYS, LOMBARDI_DIVISOR } from "@/shared/constants/statistics";

/**
 * Pure calculations behind the exercise statistics: no database, no request.
 * Weights are normalized to kg, so sessions logged in lbs and kg aggregate on one scale.
 */

export const statisticsTimeframeSchema = z.enum([
  STATISTICS_TIMEFRAMES.FOUR_WEEKS,
  STATISTICS_TIMEFRAMES.EIGHT_WEEKS,
  STATISTICS_TIMEFRAMES.TWELVE_WEEKS,
  STATISTICS_TIMEFRAMES.ONE_YEAR,
]);

export type StatisticsTimeframe = z.infer<typeof statisticsTimeframeSchema>;

export interface StatisticsSet {
  types: readonly string[];
  valuesInt: readonly number[] | null;
  valuesSec: readonly number[] | null;
  units: readonly string[] | null;
}

export interface StatisticsSessionExercise {
  workoutSession: { startedAt: Date };
  sets: readonly StatisticsSet[];
}

/** From the start of the first day (UTC) of the timeframe to the end of today (UTC). */
export function timeframeDateRange(timeframe: StatisticsTimeframe, now: Date = new Date()) {
  const endDate = new Date(now);
  const startDate = new Date(now);

  if (timeframe === STATISTICS_TIMEFRAMES.ONE_YEAR) {
    startDate.setFullYear(startDate.getFullYear() - 1);
  } else {
    startDate.setDate(startDate.getDate() - TIMEFRAME_DAYS[timeframe]);
  }

  startDate.setUTCHours(0, 0, 0, 0);
  endDate.setUTCHours(23, 59, 59, 999);

  return { startDate, endDate };
}

function weightInKg(set: StatisticsSet, weightIndex: number): number {
  const unit = set.units?.[weightIndex] === "lbs" ? "lbs" : "kg";
  return convertWeight(set.valuesInt![weightIndex], unit, "kg");
}

const dayKey = (date: Date) => date.toISOString().split("T")[0];

/** Lombardi formula: 1RM = Weight × (1 + (Reps ÷ 30)). */
export function estimateOneRepMax(weight: number, reps: number): number {
  return weight * (1 + reps / LOMBARDI_DIVISOR);
}

/** Best estimated 1RM per day, oldest first, rounded to 0.1 kg. */
export function computeOneRepMaxProgression(sessionExercises: readonly StatisticsSessionExercise[]) {
  const bestByDay = new Map<string, { date: Date; oneRepMax: number }>();

  for (const sessionExercise of sessionExercises) {
    let best = 0;

    for (const set of sessionExercise.sets) {
      const weightIndex = set.types.indexOf("WEIGHT");
      const repsIndex = set.types.indexOf("REPS");

      if (weightIndex !== -1 && repsIndex !== -1 && set.valuesInt && set.valuesInt[weightIndex] && set.valuesInt[repsIndex]) {
        best = Math.max(best, estimateOneRepMax(weightInKg(set, weightIndex), set.valuesInt[repsIndex]));
      }
    }

    if (best > 0) {
      const day = dayKey(sessionExercise.workoutSession.startedAt);
      const current = bestByDay.get(day);
      if (!current || best > current.oneRepMax) {
        bestByDay.set(day, { date: sessionExercise.workoutSession.startedAt, oneRepMax: Math.round(best * 10) / 10 });
      }
    }
  }

  return Array.from(bestByDay.values())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ date, oneRepMax }) => ({ date: date.toISOString(), estimatedOneRepMax: oneRepMax }));
}

/** Heaviest weight lifted per day, oldest first, rounded to 0.1 kg. */
export function computeWeightProgression(sessionExercises: readonly StatisticsSessionExercise[]) {
  const maxByDay = new Map<string, { date: Date; maxWeight: number }>();

  for (const sessionExercise of sessionExercises) {
    let maxWeight = 0;

    for (const set of sessionExercise.sets) {
      const weightIndex = set.types.indexOf("WEIGHT");
      if (weightIndex !== -1 && set.valuesInt && set.valuesInt[weightIndex]) {
        maxWeight = Math.max(maxWeight, weightInKg(set, weightIndex));
      }
    }

    if (maxWeight > 0) {
      const day = dayKey(sessionExercise.workoutSession.startedAt);
      const current = maxByDay.get(day);
      if (!current || maxWeight > current.maxWeight) {
        maxByDay.set(day, { date: sessionExercise.workoutSession.startedAt, maxWeight });
      }
    }
  }

  return Array.from(maxByDay.values())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ date, maxWeight }) => ({ date: date.toISOString(), weight: Math.round(maxWeight * 10) / 10 }));
}

/** ISO week key, e.g. "2026-W50". */
export function isoWeekKey(date: Date): string {
  const tempDate = new Date(date.getTime());
  tempDate.setHours(0, 0, 0, 0);
  tempDate.setDate(tempDate.getDate() + 3 - ((tempDate.getDay() + 6) % 7));
  const week1 = new Date(tempDate.getFullYear(), 0, 4);
  const weekNumber = 1 + Math.round(((tempDate.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `${tempDate.getFullYear()}-W${weekNumber.toString().padStart(2, "0")}`;
}

/** The Monday of the date's week. */
export function weekStartDate(date: Date): Date {
  const tempDate = new Date(date);
  const day = tempDate.getDay();
  const diff = tempDate.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(tempDate.setDate(diff));
}

/**
 * Volume of one set: reps × weight (kg) for weighted sets, reps for bodyweight sets,
 * seconds for timed sets. TIME stores minutes in valuesInt and seconds in valuesSec.
 */
export function setVolume(set: StatisticsSet): number {
  const weightIndex = set.types.indexOf("WEIGHT");
  const repsIndex = set.types.indexOf("REPS");
  const timeIndex = set.types.indexOf("TIME");

  if (weightIndex !== -1 && repsIndex !== -1 && set.valuesInt && set.valuesInt[weightIndex] && set.valuesInt[repsIndex]) {
    return set.valuesInt[repsIndex] * weightInKg(set, weightIndex);
  }

  if (repsIndex !== -1 && set.valuesInt && set.valuesInt[repsIndex]) {
    return set.valuesInt[repsIndex];
  }

  if (timeIndex !== -1 && (set.valuesInt || set.valuesSec)) {
    const minutes = set.valuesInt?.[timeIndex] ?? 0;
    const seconds = set.valuesSec?.[timeIndex] ?? 0;
    return minutes * 60 + seconds;
  }

  return 0;
}

/** Total volume and number of sets per ISO week, oldest first. */
export function computeWeeklyVolume(sessionExercises: readonly StatisticsSessionExercise[]) {
  const weekly = new Map<string, { weekStart: Date; totalVolume: number; setCount: number }>();

  for (const sessionExercise of sessionExercises) {
    const weekKey = isoWeekKey(sessionExercise.workoutSession.startedAt);
    const weekStart = weekStartDate(sessionExercise.workoutSession.startedAt);

    for (const set of sessionExercise.sets) {
      const volume = setVolume(set);

      if (volume > 0) {
        const current = weekly.get(weekKey) || { weekStart, totalVolume: 0, setCount: 0 };
        weekly.set(weekKey, { weekStart, totalVolume: current.totalVolume + volume, setCount: current.setCount + 1 });
      }
    }
  }

  return Array.from(weekly.entries())
    .sort(([, a], [, b]) => a.weekStart.getTime() - b.weekStart.getTime())
    .map(([week, data]) => ({
      week,
      weekStart: data.weekStart.toISOString(),
      totalVolume: Math.round(data.totalVolume),
      setCount: data.setCount,
    }));
}
