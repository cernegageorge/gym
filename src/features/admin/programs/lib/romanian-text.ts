/**
 * The site is Romanian only and shows the `...En` columns for Romanian, so the admin edits a single text
 * and it is written into every language column.
 */

export function titleInAllLanguages(value: string) {
  return {
    title: value,
    titleEn: value,
    titleEs: value,
    titlePt: value,
    titleRu: value,
    titleZhCn: value,
  };
}

export function descriptionInAllLanguages(value: string) {
  return {
    description: value,
    descriptionEn: value,
    descriptionEs: value,
    descriptionPt: value,
    descriptionRu: value,
    descriptionZhCn: value,
  };
}

/** The Romanian text of a stored row: the `...En` column, or the base column when it is empty. */
export function romanianText(texts: { en?: string | null; base?: string | null }): string {
  return texts.en || texts.base || "";
}
