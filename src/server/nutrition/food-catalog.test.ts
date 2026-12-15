import { describe, expect, it } from "vitest";
import recipesData from "@brand/data/recipes-ro.json";
import foodsData from "@brand/data/foods-ro.json";

import { getFood, getReadyRecipes, searchFoods } from "./food-catalog";

const foods = foodsData as unknown as { id: string; name: string; kcal: number; portions: { label: string; grams: number }[] }[];
const recipes = recipesData as unknown as { slug: string; servings: number; ingredients: { foodId: string; grams: number }[] }[];

describe("food catalog data", () => {
  it("has unique ids and names, and sane values", () => {
    expect(new Set(foods.map((food) => food.id)).size).toBe(foods.length);
    expect(new Set(foods.map((food) => food.name.toLowerCase())).size).toBe(foods.length);
    for (const food of foods) {
      expect(food.kcal).toBeGreaterThanOrEqual(0);
      expect(food.kcal).toBeLessThan(1000);
      expect(food.name).not.toMatch(/[şţŞŢ]/);
      for (const portion of food.portions) expect(portion.grams).toBeGreaterThan(0);
    }
  });

  it("ready-made recipes use only foods of the catalog", () => {
    expect(new Set(recipes.map((recipe) => recipe.slug)).size).toBe(recipes.length);
    for (const recipe of recipes) {
      expect(recipe.servings).toBeGreaterThanOrEqual(1);
      for (const ingredient of recipe.ingredients) {
        expect(getFood(ingredient.foodId), `${recipe.slug}: ${ingredient.foodId}`).not.toBeNull();
        expect(ingredient.grams).toBeGreaterThan(0);
      }
    }
    expect(getReadyRecipes()).toHaveLength(recipes.length);
  });

  it("finds common foods by their Romanian name, without diacritics", () => {
    expect(searchFoods("branza", 5).length).toBeGreaterThan(0);
    expect(searchFoods("piept pui", 5).length).toBeGreaterThan(0);
    expect(searchFoods("orez", 5).length).toBeGreaterThan(0);
  });
});
