import { ExerciseAttributeValueEnum } from "@prisma/client";

export type Shuffle = <T>(items: readonly T[]) => T[];

/** Fisher-Yates shuffle into a new array. */
export const shuffle: Shuffle = (items) => {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Share of the picks that should train the muscle as its primary target, when there are enough.
const PRIMARY_RATIO = 0.7;

/**
 * Picks `limit` exercises for one muscle: about 70% where it is the primary muscle,
 * the rest where it is secondary. When one kind runs short, the other fills the gap: more primary
 * ones first, then more secondary ones, so a muscle with few primary exercises still gets `limit`.
 */
export function selectExercises<T extends { id: string }>(
  primary: readonly T[],
  secondary: readonly T[],
  limit: number,
  shuffleFn: Shuffle = shuffle,
): T[] {
  const primaryIds = new Set(primary.map((exercise) => exercise.id));
  const shuffledPrimary = shuffleFn(primary);
  const shuffledSecondary = shuffleFn(secondary.filter((exercise) => !primaryIds.has(exercise.id)));

  const targetPrimary = Math.ceil(limit * PRIMARY_RATIO);
  const targetSecondary = limit - targetPrimary;

  const selected = [...shuffledPrimary.slice(0, targetPrimary), ...shuffledSecondary.slice(0, targetSecondary)];
  const spare = [...shuffledPrimary.slice(targetPrimary), ...shuffledSecondary.slice(targetSecondary)];
  selected.push(...spare.slice(0, Math.max(0, limit - selected.length)));

  // Final shuffle so primary exercises don't always come first.
  return shuffleFn(selected).slice(0, limit);
}

// Equipment that needs nothing extra: exercises with it fit whatever equipment was selected.
const NO_EQUIPMENT: ExerciseAttributeValueEnum[] = [ExerciseAttributeValueEnum.BODY_ONLY, ExerciseAttributeValueEnum.NONE];

export interface MuscleQueryPlan {
  /** Which attribute holds the selected value: a muscle (primary, then secondary) or the exercise type. */
  attribute: "muscle" | "type";
  /** Equipment the exercises must use one of; null for no equipment filter. */
  equipment: ExerciseAttributeValueEnum[] | null;
  /** Whether stretching exercises may be picked (they are left out of ordinary muscle sessions). */
  includeStretching: boolean;
}

/**
 * How to look up exercises for one selected value of the session builder. Breathing and pelvic floor
 * exercises need no equipment, so the selected equipment does not filter them. Stretching is an exercise
 * type: any muscle, with the selected equipment or none at all.
 */
export function planMuscleQuery(muscle: ExerciseAttributeValueEnum, equipment: ExerciseAttributeValueEnum[]): MuscleQueryPlan {
  switch (muscle) {
    case ExerciseAttributeValueEnum.BREATHING:
    case ExerciseAttributeValueEnum.PELVIC_FLOOR:
      return { attribute: "muscle", equipment: null, includeStretching: true };
    case ExerciseAttributeValueEnum.STRETCHING:
      return { attribute: "type", equipment: [...new Set([...equipment, ...NO_EQUIPMENT])], includeStretching: true };
    default:
      return { attribute: "muscle", equipment, includeStretching: false };
  }
}
