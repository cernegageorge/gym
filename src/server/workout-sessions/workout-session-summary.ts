interface SummarySet {
  completed: boolean;
  types: readonly string[];
  valuesInt: readonly number[] | null;
}

export interface SessionTotals {
  totalSets: number;
  totalReps: number;
  /** Sum of weight × reps over completed sets. */
  totalVolume: number;
  totalWeightLifted: number;
  caloriesBurned: number;
}

// Strength training is ~6 METs. Calories = METs × body weight (kg) × hours.
const STRENGTH_MET = 6;
// No body weight is stored yet, so the estimate assumes 70 kg.
const ASSUMED_WEIGHT_KG = 70;

export function computeSessionTotals(exercises: readonly { sets: readonly SummarySet[] }[], durationSeconds: number | null): SessionTotals {
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let totalWeightLifted = 0;

  for (const exercise of exercises) {
    for (const set of exercise.sets) {
      if (!set.completed) continue;

      totalSets++;

      // Read reps/weight by their type index. Columns are user-reorderable, so REPS
      // isn't necessarily column 0 or WEIGHT column 1.
      const repsIndex = set.types.indexOf("REPS");
      const weightIndex = set.types.indexOf("WEIGHT");

      if (repsIndex !== -1 && set.valuesInt && set.valuesInt[repsIndex]) {
        const reps = set.valuesInt[repsIndex];
        totalReps += reps;

        if (weightIndex !== -1 && set.valuesInt[weightIndex]) {
          const weight = set.valuesInt[weightIndex];
          totalVolume += weight * reps;
          totalWeightLifted += weight;
        }
      }
    }
  }

  const durationHours = (durationSeconds || 0) / 3600;
  const caloriesBurned = Math.round(STRENGTH_MET * ASSUMED_WEIGHT_KG * durationHours);

  return { totalSets, totalReps, totalVolume, totalWeightLifted, caloriesBurned };
}
