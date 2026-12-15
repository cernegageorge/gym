import type { Food, RecipeView } from "@/entities/food/types/food.types";

/** One line of the calculator: a food and how much of it, in grams or in one of its portions */
export interface CalculatorItem {
  key: string;
  food: Food;
  /** Index in food.portions, or -1 for grams */
  portionIndex: number;
  amount: number;
}

let nextKey = 0;
function newKey(): string {
  nextKey += 1;
  return `item-${nextKey}`;
}

export function itemGrams(item: CalculatorItem): number {
  const portion = item.portionIndex >= 0 ? item.food.portions[item.portionIndex] : null;
  return portion ? item.amount * portion.grams : item.amount;
}

/** A new line for a food: one of its first portion when it has one, otherwise 100 g */
export function newItem(food: Food): CalculatorItem {
  if (food.portions.length) return { key: newKey(), food, portionIndex: 0, amount: 1 };
  return { key: newKey(), food, portionIndex: -1, amount: 100 };
}

/** Lines for a saved or ready-made recipe: the grams it stores */
export function itemsFromRecipe(recipe: RecipeView): CalculatorItem[] {
  return recipe.ingredients.map(({ food, grams }) => ({ key: newKey(), food, portionIndex: -1, amount: grams }));
}

export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("ro-RO", { maximumFractionDigits }).format(value);
}
