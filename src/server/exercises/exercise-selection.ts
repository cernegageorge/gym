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
 * the rest where it is secondary, topped up with more primary ones when secondaries run out.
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

  const selected = shuffledPrimary.slice(0, targetPrimary);

  if (selected.length < limit) {
    selected.push(...shuffledSecondary.slice(0, targetSecondary));

    const stillNeeded = limit - selected.length;
    if (stillNeeded > 0) {
      selected.push(...shuffledPrimary.slice(targetPrimary, targetPrimary + stillNeeded));
    }
  }

  // Final shuffle so primary exercises don't always come first.
  return shuffleFn(selected).slice(0, limit);
}
