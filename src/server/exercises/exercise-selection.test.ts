import { describe, expect, it } from "vitest";
import { ExerciseAttributeValueEnum as V } from "@prisma/client";

import { planMuscleQuery, selectExercises, type Shuffle } from "./exercise-selection";

// Keeps order, so the picks are predictable.
const noShuffle: Shuffle = (items) => [...items];

const exercises = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i + 1}` }));

describe("selectExercises", () => {
  it("takes about 70% primary and 30% secondary exercises", () => {
    const picked = selectExercises(exercises("p", 10), exercises("s", 10), 10, noShuffle);

    expect(picked.filter((e) => e.id.startsWith("p"))).toHaveLength(7);
    expect(picked.filter((e) => e.id.startsWith("s"))).toHaveLength(3);
  });

  it("tops up with more primary exercises when there are not enough secondary ones", () => {
    const picked = selectExercises(exercises("p", 10), exercises("s", 1), 5, noShuffle);

    // 4 primary (70% of 5, rounded up) + 1 secondary = 5: nothing missing.
    expect(picked.map((e) => e.id)).toEqual(["p1", "p2", "p3", "p4", "s1"]);

    const onlyPrimary = selectExercises(exercises("p", 10), [], 5, noShuffle);
    expect(onlyPrimary.map((e) => e.id)).toEqual(["p1", "p2", "p3", "p4", "p5"]);
  });

  it("never picks an exercise twice when it is both primary and secondary", () => {
    const shared = { id: "p1" };
    const picked = selectExercises([shared, { id: "p2" }], [shared, { id: "s1" }], 4, noShuffle);

    expect(picked.map((e) => e.id)).toEqual(["p1", "p2", "s1"]);
  });

  it("fills with secondary exercises when there are too few primary ones, at the default limit of 3", () => {
    // 70% of 3 rounds up to 3 primary slots; the missing ones come from the secondary exercises.
    const picked = selectExercises(exercises("p", 1), exercises("s", 5), 3, noShuffle);
    expect(picked.map((e) => e.id)).toEqual(["p1", "s1", "s2"]);

    const onlySecondary = selectExercises([], exercises("s", 5), 3, noShuffle);
    expect(onlySecondary.map((e) => e.id)).toEqual(["s1", "s2", "s3"]);
  });

  it("still takes only primary exercises at the default limit when there are enough", () => {
    const picked = selectExercises(exercises("p", 5), exercises("s", 5), 3, noShuffle);
    expect(picked.map((e) => e.id)).toEqual(["p1", "p2", "p3"]);
  });

  it("returns what exists when there are fewer exercises than the limit", () => {
    expect(selectExercises(exercises("p", 1), [], 3, noShuffle)).toHaveLength(1);
    expect(selectExercises([], [], 3, noShuffle)).toEqual([]);
  });
});

describe("planMuscleQuery", () => {
  it("keeps the selected equipment and leaves stretching out for ordinary muscles", () => {
    expect(planMuscleQuery(V.CHEST, [V.DUMBBELL])).toEqual({ attribute: "muscle", equipment: [V.DUMBBELL], includeStretching: false });
  });

  it("ignores equipment for breathing and pelvic floor exercises", () => {
    expect(planMuscleQuery(V.BREATHING, [V.BARBELL])).toEqual({ attribute: "muscle", equipment: null, includeStretching: true });
    expect(planMuscleQuery(V.PELVIC_FLOOR, [])).toEqual({ attribute: "muscle", equipment: null, includeStretching: true });
  });

  it("looks stretching up by type, with the selected equipment or none", () => {
    expect(planMuscleQuery(V.STRETCHING, [V.FOAM_ROLL, V.BODY_ONLY])).toEqual({
      attribute: "type",
      equipment: [V.FOAM_ROLL, V.BODY_ONLY, V.NONE],
      includeStretching: true,
    });
  });
});
