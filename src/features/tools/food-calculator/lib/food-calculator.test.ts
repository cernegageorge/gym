import { describe, expect, it } from "vitest";

import { itemGrams, itemsFromRecipe, newItem } from "./food-calculator";

const egg = {
  id: "ciqual-1",
  name: "Ou de găină, fiert",
  group: "",
  kcal: 140,
  protein: 13,
  carbs: 1,
  fat: 10,
  sugars: 0,
  fibre: 0,
  satFat: 3,
  salt: 0.3,
  portions: [{ label: "1 ou mare", grams: 50 }],
};

describe("food calculator items", () => {
  it("starts a food with a portion when it has one, else 100 g", () => {
    expect(itemGrams(newItem(egg))).toBe(50);
    expect(itemGrams(newItem({ ...egg, portions: [] }))).toBe(100);
  });

  it("multiplies the portion by the amount", () => {
    expect(itemGrams({ ...newItem(egg), amount: 3 })).toBe(150);
    expect(itemGrams({ ...newItem(egg), portionIndex: -1, amount: 80 })).toBe(80);
  });

  it("loads a recipe in grams with unique keys", () => {
    const items = itemsFromRecipe({ id: "r", name: "Omletă", servings: 1, ingredients: [{ food: egg, grams: 120 }, { food: egg, grams: 60 }] });
    expect(items.map(itemGrams)).toEqual([120, 60]);
    expect(new Set(items.map((item) => item.key)).size).toBe(2);
  });
});
