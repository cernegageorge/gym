import { describe, expect, it } from "vitest";

import {
  computeOneRepMaxProgression,
  computeWeeklyVolume,
  computeWeightProgression,
  estimateOneRepMax,
  isoWeekKey,
  setVolume,
  timeframeDateRange,
} from "./exercise-statistics";

const set = (types: string[], valuesInt: number[], units: string[] = [], valuesSec: number[] = []) => ({
  types,
  valuesInt,
  valuesSec,
  units,
});

const at = (iso: string, sets: ReturnType<typeof set>[]) => ({ workoutSession: { startedAt: new Date(iso) }, sets });

describe("estimateOneRepMax", () => {
  it("uses the Lombardi formula", () => {
    expect(estimateOneRepMax(100, 0)).toBe(100);
    expect(estimateOneRepMax(90, 6)).toBeCloseTo(108);
  });
});

describe("computeOneRepMaxProgression", () => {
  it("keeps the best set of each day, oldest day first, in kg", () => {
    const result = computeOneRepMaxProgression([
      at("2026-12-08T10:00:00Z", [set(["WEIGHT", "REPS"], [80, 10]), set(["WEIGHT", "REPS"], [90, 3])]),
      at("2026-12-01T10:00:00Z", [set(["REPS", "WEIGHT"], [5, 100], ["", "lbs"])]),
    ]);

    expect(result).toEqual([
      { date: "2026-12-01T10:00:00.000Z", estimatedOneRepMax: 52.9 }, // 100 lbs = 45.36 kg × 7/6
      { date: "2026-12-08T10:00:00.000Z", estimatedOneRepMax: 106.7 }, // 80 × (1 + 10/30)
    ]);
  });

  it("ignores sets without both weight and reps", () => {
    expect(computeOneRepMaxProgression([at("2026-12-08T10:00:00Z", [set(["REPS"], [20])])])).toEqual([]);
  });
});

describe("computeWeightProgression", () => {
  it("keeps the heaviest weight of each day", () => {
    const result = computeWeightProgression([
      at("2026-12-08T10:00:00Z", [set(["WEIGHT", "REPS"], [60, 8]), set(["WEIGHT", "REPS"], [70, 5])]),
      at("2026-12-08T18:00:00Z", [set(["WEIGHT", "REPS"], [65, 5])]),
    ]);

    expect(result).toEqual([{ date: "2026-12-08T10:00:00.000Z", weight: 70 }]);
  });
});

describe("setVolume", () => {
  it("is reps × kg for weighted sets", () => {
    expect(setVolume(set(["WEIGHT", "REPS"], [50, 10]))).toBe(500);
  });

  it("is the number of reps for bodyweight sets", () => {
    expect(setVolume(set(["REPS"], [15]))).toBe(15);
  });

  it("is the duration in seconds for timed sets, minutes included", () => {
    expect(setVolume(set(["TIME"], [3], [], [0]))).toBe(180);
    expect(setVolume(set(["TIME"], [1], [], [30]))).toBe(90);
  });
});

describe("computeWeeklyVolume", () => {
  it("adds the sets of the same ISO week together", () => {
    const result = computeWeeklyVolume([
      at("2026-12-08T10:00:00Z", [set(["WEIGHT", "REPS"], [50, 10])]),
      at("2026-12-10T10:00:00Z", [set(["REPS"], [20])]),
      at("2026-12-15T10:00:00Z", [set(["REPS"], [5])]),
    ]);

    expect(result.map(({ week, totalVolume, setCount }) => ({ week, totalVolume, setCount }))).toEqual([
      { week: "2026-W50", totalVolume: 520, setCount: 2 },
      { week: "2026-W51", totalVolume: 5, setCount: 1 },
    ]);
  });
});

describe("isoWeekKey", () => {
  it("puts the first days of January in the last week of the previous year when ISO says so", () => {
    expect(isoWeekKey(new Date(2027, 0, 1, 12))).toBe("2026-W53");
  });
});

describe("timeframeDateRange", () => {
  it("spans from the start of the first day to the end of today, in UTC", () => {
    const { startDate, endDate } = timeframeDateRange("4weeks", new Date("2026-12-14T12:00:00Z"));

    expect(startDate.toISOString()).toBe("2026-11-16T00:00:00.000Z");
    expect(endDate.toISOString()).toBe("2026-12-14T23:59:59.999Z");
  });
});
