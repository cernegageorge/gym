import { ExerciseAttributeValueEnum } from "@prisma/client";

import * as repo from "./exercise.repository";
import { planMuscleQuery, selectExercises } from "./exercise-selection";

// Muscle groups listed, in this order, when browsing exercises by muscle.
const BROWSABLE_MUSCLES = [
  ExerciseAttributeValueEnum.CHEST,
  ExerciseAttributeValueEnum.BACK,
  ExerciseAttributeValueEnum.SHOULDERS,
  ExerciseAttributeValueEnum.BICEPS,
  ExerciseAttributeValueEnum.TRICEPS,
  ExerciseAttributeValueEnum.QUADRICEPS,
  ExerciseAttributeValueEnum.HAMSTRINGS,
  ExerciseAttributeValueEnum.GLUTES,
  ExerciseAttributeValueEnum.CALVES,
  ExerciseAttributeValueEnum.ABDOMINALS,
  ExerciseAttributeValueEnum.FOREARMS,
  ExerciseAttributeValueEnum.TRAPS,
  ExerciseAttributeValueEnum.LATS,
  ExerciseAttributeValueEnum.BREATHING,
  ExerciseAttributeValueEnum.PELVIC_FLOOR,
];

async function requireAttributeNameIds() {
  const ids = await repo.findAttributeNameIds();

  if (!ids) {
    throw new Error("Missing attributes in database");
  }

  return ids;
}

/**
 * Exercises generated for a session: `limit` per muscle, mostly ones where the muscle is primary.
 * Muscles without any exercise for this equipment are left out.
 */
export async function generateExercisesForMuscles(
  equipment: ExerciseAttributeValueEnum[],
  muscles: ExerciseAttributeValueEnum[],
  limit: number,
) {
  const ids = await requireAttributeNameIds();

  // Below this many primary exercises, secondary ones are fetched too.
  const MINIMUM_THRESHOLD = 20;
  // A larger pool than needed, for better randomization.
  const poolSize = Math.max(limit * 4, 30);

  const exercisesByMuscle = await Promise.all(
    muscles.map(async (muscle) => {
      const plan = planMuscleQuery(muscle, equipment);
      const base = {
        muscle,
        equipmentAttributeNameId: ids.equipment,
        equipment: plan.equipment,
        includeStretching: plan.includeStretching,
      };

      // Stretching is an exercise type, not a muscle: one pool, no primary/secondary split.
      if (plan.attribute === "type") {
        const pool = await repo.findExercisesForMuscle({ ...base, muscleAttributeNameId: ids.type, take: poolSize * 2 });

        return { muscle, exercises: selectExercises(pool, [], limit) };
      }

      const primary = await repo.findExercisesForMuscle({ ...base, muscleAttributeNameId: ids.primaryMuscle, take: poolSize });

      const secondary =
        primary.length < MINIMUM_THRESHOLD
          ? await repo.findExercisesForMuscle({
              ...base,
              muscleAttributeNameId: ids.secondaryMuscle,
              excludeIds: primary.map((exercise) => exercise.id),
              take: poolSize - primary.length,
            })
          : [];

      return { muscle, exercises: selectExercises(primary, secondary, limit) };
    }),
  );

  return exercisesByMuscle.filter((group) => group.exercises.length > 0);
}

/** Every exercise doable with `equipment`, grouped by primary muscle and sorted by English name. */
export async function getExercisesByMuscleGroup(equipment: ExerciseAttributeValueEnum[]) {
  const ids = await requireAttributeNameIds();

  const exercisesByMuscle = await Promise.all(
    BROWSABLE_MUSCLES.map(async (muscle) => ({
      muscle,
      exercises: await repo.findExercisesForMuscle({
        muscle,
        muscleAttributeNameId: ids.primaryMuscle,
        equipmentAttributeNameId: ids.equipment,
        equipment,
        orderBy: { nameEn: "asc" },
      }),
    })),
  );

  return exercisesByMuscle.filter((group) => group.exercises.length > 0);
}

/**
 * A random replacement for an exercise of the session: another exercise for the same muscle
 * and equipment, not in `excludeExerciseIds`. Null when there is none.
 */
export async function findAlternativeExercise(
  muscle: ExerciseAttributeValueEnum,
  equipment: ExerciseAttributeValueEnum[],
  excludeExerciseIds: string[],
): Promise<repo.ExerciseWithAttributes | null> {
  const ids = await requireAttributeNameIds();
  const POOL_SIZE = 50;
  const plan = planMuscleQuery(muscle, equipment);
  const base = {
    muscle,
    equipmentAttributeNameId: ids.equipment,
    equipment: plan.equipment,
    includeStretching: plan.includeStretching,
  };

  const primary = await repo.findExercisesForMuscle({
    ...base,
    muscleAttributeNameId: plan.attribute === "type" ? ids.type : ids.primaryMuscle,
    excludeIds: excludeExerciseIds,
    take: POOL_SIZE,
  });

  // Too few primary alternatives: also offer exercises where the muscle is secondary.
  const candidates =
    primary.length < 3 && plan.attribute === "muscle"
      ? [
          ...primary,
          ...(await repo.findExercisesForMuscle({
            ...base,
            muscleAttributeNameId: ids.secondaryMuscle,
            excludeIds: [...excludeExerciseIds, ...primary.map((exercise) => exercise.id)],
            take: POOL_SIZE - primary.length,
          })),
        ]
      : primary;

  if (candidates.length === 0) {
    return null;
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

export async function getExerciseCatalogPage(params: {
  page: number;
  limit: number;
  search?: string;
  muscle?: string;
  equipment?: string;
}) {
  const { page, limit, search, muscle, equipment } = params;
  const { totalCount, exercises } = await repo.findExerciseCatalogPage({
    search,
    muscle,
    equipment,
    skip: (page - 1) * limit,
    take: limit,
  });

  const totalPages = Math.ceil(totalCount / limit);

  return {
    data: exercises,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getFavoriteExercises(userId: string) {
  const favorites = await repo.findFavoriteExercises(userId);

  return favorites.map((favorite) => ({
    exerciseId: favorite.exerciseId,
    updatedAt: favorite.updatedAt.toISOString(),
  }));
}

export function replaceFavoriteExercises(userId: string, exerciseIds: string[]) {
  return repo.replaceFavoriteExercises(userId, exerciseIds);
}
