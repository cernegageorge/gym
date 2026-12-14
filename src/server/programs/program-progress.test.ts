import { describe, expect, it } from "vitest";

import { computeEnrollmentStats, computeNextPosition } from "./program-progress";

// Week 1 has 3 sessions, week 2 has 2.
const weeks = [
  { weekNumber: 1, sessions: [{}, {}, {}] },
  { weekNumber: 2, sessions: [{}, {}] },
];

const done = { completedAt: new Date("2026-12-01") };
const open = { completedAt: null };

describe("computeEnrollmentStats", () => {
  it("counts completed sessions against every session of the program", () => {
    const stats = computeEnrollmentStats({
      currentWeek: 1,
      currentSession: 3,
      program: { weeks },
      sessionProgress: [done, done, open],
    });

    expect(stats).toEqual({
      totalSessions: 5,
      completedSessions: 2,
      completionPercentage: 40,
      currentWeek: 1,
      currentSession: 3,
      isProgramCompleted: false,
    });
  });

  it("marks the program completed once every session is done", () => {
    const stats = computeEnrollmentStats({
      currentWeek: 2,
      currentSession: 2,
      program: { weeks },
      sessionProgress: [done, done, done, done, done],
    });

    expect(stats.completionPercentage).toBe(100);
    expect(stats.isProgramCompleted).toBe(true);
  });

  it("never calls an empty program completed", () => {
    const stats = computeEnrollmentStats({ currentWeek: 1, currentSession: 1, program: { weeks: [] }, sessionProgress: [] });

    expect(stats.completionPercentage).toBe(0);
    expect(stats.isProgramCompleted).toBe(false);
  });
});

describe("computeNextPosition", () => {
  it("moves to the next session of the same week", () => {
    expect(computeNextPosition(weeks, 1, 1, 1)).toEqual({
      isCompleted: false,
      currentWeek: 1,
      currentSession: 2,
      nextWeek: 1,
      nextSession: 2,
    });
  });

  it("moves to the first session of the next week after the last one of a week", () => {
    expect(computeNextPosition(weeks, 1, 3, 3)).toMatchObject({ nextWeek: 2, nextSession: 1 });
  });

  it("stays on the last week when sessions were completed out of order", () => {
    // Last session of the last week done, but an earlier one is still open.
    expect(computeNextPosition(weeks, 2, 2, 4)).toMatchObject({ isCompleted: false, nextWeek: 2, nextSession: 1 });
  });

  it("keeps the finished session as the position once the program is completed", () => {
    expect(computeNextPosition(weeks, 2, 2, 5)).toEqual({
      isCompleted: true,
      currentWeek: 2,
      currentSession: 2,
      nextWeek: null,
      nextSession: null,
    });
  });
});
