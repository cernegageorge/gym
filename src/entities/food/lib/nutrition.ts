import type { FoodQuantity, NutritionTotals } from "@/entities/food/types/food.types";

const NUTRIENTS = ["kcal", "protein", "carbs", "fat", "sugars", "fibre", "satFat", "salt"] as const;

const EMPTY: NutritionTotals = { grams: 0, kcal: 0, protein: 0, carbs: 0, fat: 0, sugars: 0, fibre: 0, satFat: 0, salt: 0 };

/** Sum of the nutrients of foods eaten in the given quantities; a nutrient the table lacks counts as 0 */
export function sumNutrition(items: FoodQuantity[]): NutritionTotals {
  const totals = { ...EMPTY };
  for (const { food, grams } of items) {
    if (!(grams > 0)) continue;
    totals.grams += grams;
    for (const key of NUTRIENTS) {
      totals[key] += ((food[key] ?? 0) * grams) / 100;
    }
  }
  return totals;
}

/** Totals divided by a factor: per serving (factor = servings) or per 100 g (factor = grams / 100) */
export function divideNutrition(totals: NutritionTotals, factor: number): NutritionTotals {
  if (!(factor > 0)) return { ...EMPTY };
  const result = { ...EMPTY, grams: totals.grams / factor };
  for (const key of NUTRIENTS) result[key] = totals[key] / factor;
  return result;
}

export function per100g(totals: NutritionTotals): NutritionTotals {
  return divideNutrition(totals, totals.grams / 100);
}

/** Share of the energy that comes from protein, carbohydrates and fat (4/4/9 kcal per gram), in percent */
export function macroEnergySplit(totals: NutritionTotals): { protein: number; carbs: number; fat: number } {
  const protein = totals.protein * 4;
  const carbs = totals.carbs * 4;
  const fat = totals.fat * 9;
  const sum = protein + carbs + fat;
  if (sum <= 0) return { protein: 0, carbs: 0, fat: 0 };
  return { protein: (protein / sum) * 100, carbs: (carbs / sum) * 100, fat: (fat / sum) * 100 };
}
