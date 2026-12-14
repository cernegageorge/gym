interface NamedExercise {
  name?: string | null;
  nameEn?: string | null;
  nameRo?: string | null;
}

/**
 * The exercise name to show for a locale. The `name` column holds the original (English) name;
 * a missing translation falls back to English, so an exercise never renders without a name.
 */
export function getExerciseName(exercise: NamedExercise, locale: string): string {
  const english = exercise.nameEn || exercise.name || "";
  if (locale === "ro") return exercise.nameRo || english;
  if (locale === "fr") return exercise.name || english;
  return english;
}
