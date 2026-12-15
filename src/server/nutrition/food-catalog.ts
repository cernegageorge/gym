import recipesData from "@brand/data/recipes-ro.json";
import foodsData from "@brand/data/foods-ro.json";

import { buildFoodIndex, searchFoodIndex, type CatalogFood } from "./food-search";

import type { Food, RecipeView } from "@/entities/food/types/food.types";

/**
 * The food catalog (brand/data/foods-ro.json, from the CIQUAL 2020 table, CC-BY 4.0, with Romanian names) and the
 * ready-made recipes (brand/data/recipes-ro.json). Both are static files, read once per server instance.
 */

interface ReadyRecipeData {
  slug: string;
  name: string;
  category: string;
  servings: number;
  description?: string;
  steps?: string[];
  ingredients: { foodId: string; grams: number }[];
}

const foods = foodsData as unknown as CatalogFood[];
const foodsById = new Map(foods.map((food) => [food.id, food]));
let index: ReturnType<typeof buildFoodIndex> | null = null;

function toFood({ keywords: _keywords, ...food }: CatalogFood): Food {
  return food;
}

export function searchFoods(query: string, limit = 20): Food[] {
  index ??= buildFoodIndex(foods);
  return searchFoodIndex(index, query, limit).map(toFood);
}

export function getFood(id: string): Food | null {
  const food = foodsById.get(id);
  return food ? toFood(food) : null;
}

export function getReadyRecipes(): RecipeView[] {
  return (recipesData as unknown as ReadyRecipeData[]).map((recipe) => ({
    id: recipe.slug,
    name: recipe.name,
    category: recipe.category,
    servings: recipe.servings,
    description: recipe.description,
    steps: recipe.steps,
    ingredients: recipe.ingredients.flatMap(({ foodId, grams }) => {
      const food = getFood(foodId);
      return food ? [{ food, grams }] : [];
    }),
  }));
}
