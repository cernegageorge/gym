import type { Food } from "@/entities/food/types/food.types";

export interface CatalogFood extends Food {
  /** Romanian search synonyms, space-separated */
  keywords: string;
}

/** Lowercase, without diacritics (also the old cedilla ş/ţ), so "branza" finds "Brânză" */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** A query word matches a word that starts with it, or a short word it extends by a plural ending ("oua" finds "ou") */
function wordMatches(word: string, term: string): boolean {
  return word.startsWith(term) || (word.length >= 2 && term.startsWith(word) && term.length - word.length <= 2);
}

interface IndexedFood {
  food: CatalogFood;
  name: string;
  nameWords: string[];
  keywordWords: string[];
}

export function buildFoodIndex(foods: CatalogFood[]): IndexedFood[] {
  return foods.map((food) => {
    const name = normalizeSearchText(food.name);
    return { food, name, nameWords: name.split(" "), keywordWords: normalizeSearchText(food.keywords).split(" ").filter(Boolean) };
  });
}

/**
 * Foods whose name or synonyms contain every word of the query as the start of a word.
 * Best first: the name starts with the query, then words found in the name rather than in the synonyms, then shorter names.
 */
export function searchFoodIndex(index: IndexedFood[], query: string, limit: number): CatalogFood[] {
  const terms = normalizeSearchText(query).split(" ").filter(Boolean);
  if (!terms.length) return [];
  const phrase = terms.join(" ");

  const scored: { food: CatalogFood; score: number }[] = [];
  for (const entry of index) {
    let score = 0;
    let matched = true;
    for (const term of terms) {
      if (entry.nameWords.some((word) => wordMatches(word, term))) score += 10;
      else if (entry.keywordWords.some((word) => wordMatches(word, term))) score += 6;
      else {
        matched = false;
        break;
      }
    }
    if (!matched) continue;
    if (entry.name.startsWith(phrase)) score += 20;
    else if (entry.nameWords[0].startsWith(terms[0])) score += 8;
    score -= entry.name.length / 20;
    scored.push({ food: entry.food, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.food);
}
