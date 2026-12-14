import { describe, expect, it } from "vitest";

import { getExerciseName } from "./exercise-name";

describe("getExerciseName", () => {
  const exercise = { name: "Bench Press", nameEn: "Barbell Bench Press", nameRo: "Împins la piept cu bara" };

  it("uses the Romanian name for ro", () => {
    expect(getExerciseName(exercise, "ro")).toBe("Împins la piept cu bara");
  });

  it("falls back to English when the Romanian name is missing", () => {
    expect(getExerciseName({ ...exercise, nameRo: null }, "ro")).toBe("Barbell Bench Press");
    expect(getExerciseName({ name: "Squat", nameEn: null }, "ro")).toBe("Squat");
  });

  it("keeps English for en and the original name for fr", () => {
    expect(getExerciseName(exercise, "en")).toBe("Barbell Bench Press");
    expect(getExerciseName(exercise, "fr")).toBe("Bench Press");
  });

  it("returns an empty string when there is no name at all", () => {
    expect(getExerciseName({}, "ro")).toBe("");
  });
});
