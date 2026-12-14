import { describe, expect, it } from "vitest";

import { computeSessionTotals } from "./workout-session-summary";

const set = (types: string[], valuesInt: number[], completed = true) => ({ types, valuesInt, completed });

describe("computeSessionTotals", () => {
  it("adds reps, volume and weight of completed sets only", () => {
    const totals = computeSessionTotals(
      [
        { sets: [set(["WEIGHT", "REPS"], [60, 8]), set(["WEIGHT", "REPS"], [60, 6]), set(["WEIGHT", "REPS"], [60, 5], false)] },
        { sets: [set(["REPS"], [12])] },
      ],
      null,
    );

    expect(totals).toEqual({
      totalSets: 3,
      totalReps: 26,
      totalVolume: 60 * 8 + 60 * 6,
      totalWeightLifted: 120,
      caloriesBurned: 0,
    });
  });

  it("reads reps and weight by column type, whatever their order", () => {
    const totals = computeSessionTotals([{ sets: [set(["REPS", "WEIGHT"], [10, 40])] }], null);

    expect(totals.totalReps).toBe(10);
    expect(totals.totalVolume).toBe(400);
  });

  it("counts a timed set as a set without reps or volume", () => {
    const totals = computeSessionTotals([{ sets: [set(["TIME"], [])] }], null);

    expect(totals).toMatchObject({ totalSets: 1, totalReps: 0, totalVolume: 0 });
  });

  it("estimates calories from the duration at 6 METs and 70 kg", () => {
    expect(computeSessionTotals([], 3600).caloriesBurned).toBe(420);
    expect(computeSessionTotals([], 1800).caloriesBurned).toBe(210);
  });
});
