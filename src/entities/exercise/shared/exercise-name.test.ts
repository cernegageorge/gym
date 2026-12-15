import { describe, expect, it } from "vitest";

import { getExerciseName, getExerciseText } from "./exercise-name";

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

describe("getExerciseText", () => {
  it("uses the Romanian text for ro and falls back to English, then the original", () => {
    expect(getExerciseText("<p>Ro</p>", "<p>En</p>", "<p>Fr</p>", "ro")).toBe("<p>Ro</p>");
    expect(getExerciseText(null, "<p>En</p>", "<p>Fr</p>", "ro")).toBe("<p>En</p>");
    expect(getExerciseText("", "", "<p>Fr</p>", "ro")).toBe("<p>Fr</p>");
  });

  it("keeps English for en and the original for fr", () => {
    expect(getExerciseText("<p>Ro</p>", "<p>En</p>", "<p>Fr</p>", "en")).toBe("<p>En</p>");
    expect(getExerciseText("<p>Ro</p>", "<p>En</p>", "<p>Fr</p>", "fr")).toBe("<p>Fr</p>");
  });

  it("returns null when there is no text", () => {
    expect(getExerciseText(null, null, null, "ro")).toBeNull();
  });
});
