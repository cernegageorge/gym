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

/**
 * An exercise text (description or introduction) for a locale: the Romanian translation for `ro`, the original
 * (French) column for `fr`, otherwise English. A missing translation falls back to English, then to the original.
 */
export function getExerciseText(
  ro: string | null | undefined,
  en: string | null | undefined,
  original: string | null | undefined,
  locale: string,
): string | null {
  if (locale === "fr") return original || en || null;
  if (locale === "ro") return ro || en || original || null;
  return en || original || null;
}
