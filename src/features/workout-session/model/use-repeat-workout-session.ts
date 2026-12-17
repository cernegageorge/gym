"use client";

import { useRouter } from "next/navigation";
import { ExerciseAttributeNameEnum } from "@prisma/client";

import type { WorkoutSession } from "@/shared/lib/workout-session/types/workout-session";

import { useWorkoutFeedback } from "@/shared/hooks/use-workout-feedback";
import { paths } from "@/shared/constants/paths";
import { useWorkoutBuilderStore } from "@/features/workout-builder/model/workout-builder.store";
import { getExerciseAttributesValueOf, getPrimaryMuscle, getAttributeValue } from "@/entities/exercise/shared/muscles";

/** Loads a past session's equipment, muscles and exercises into the builder and opens it on step 3. */
export function useRepeatWorkoutSession() {
  const router = useRouter();
  const loadFromSession = useWorkoutBuilderStore((s) => s.loadFromSession);
  const feedback = useWorkoutFeedback();

  return (sessionToCopy: WorkoutSession) => {
    feedback.onNextExercise();

    const allEquipment = Array.from(
      new Set(
        sessionToCopy.exercises.flatMap((ex) => getExerciseAttributesValueOf(ex, ExerciseAttributeNameEnum.EQUIPMENT)).filter(Boolean),
      ),
    );

    // The muscles stored with the session, or else the primary muscles of its exercises
    const allMuscles =
      sessionToCopy.muscles && sessionToCopy.muscles.length > 0
        ? sessionToCopy.muscles
        : Array.from(
            new Set(
              sessionToCopy.exercises
                .flatMap((ex) => getExerciseAttributesValueOf(ex, ExerciseAttributeNameEnum.PRIMARY_MUSCLE))
                .filter(Boolean),
            ),
          );

    const exercisesByMuscle = allMuscles.map((muscle) => ({
      muscle,
      exercises: sessionToCopy.exercises
        .filter((ex) => {
          const primaryMuscle = getPrimaryMuscle(ex.attributes || []);
          return primaryMuscle && getAttributeValue(primaryMuscle) === muscle;
        })
        .map((ex) => ({
          ...ex,
          id: ex.id,
          workoutSessionId: sessionToCopy.id,
          exerciseId: ex.id,
          order: ex.order,
        })),
    }));

    loadFromSession({
      equipment: allEquipment,
      muscles: allMuscles,
      exercisesByMuscle,
      exercisesOrder: sessionToCopy.exercises.map((ex) => ex.id),
    });
    router.push(`${paths.root}?fromSession=1`);
  };
}
