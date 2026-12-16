import { z } from "zod";

import { getUserFoodMap } from "./user-food.service";
import * as repo from "./recipe.repository";
import { getFood } from "./food-catalog";

import type { Food, RecipeView } from "@/entities/food/types/food.types";

import { ServerError } from "@/server/errors";

/**
 * A user's own recipes. The caller passes the id of the user it authenticated itself; ingredients reference foods of the
 * static catalog or the user's own products ("user-…"), so an id neither knows is refused on save and skipped on read.
 */

export const MAX_RECIPES_PER_USER = 200;

export const saveRecipeSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  servings: z.number().int().min(1).max(50),
  ingredients: z
    .array(z.object({ foodId: z.string().min(1).max(40), grams: z.number().positive().max(10000) }))
    .min(1)
    .max(60),
});

export type SaveRecipeInput = z.infer<typeof saveRecipeSchema>;

type RecipeRecord = Awaited<ReturnType<typeof repo.createRecipe>>;

type FoodResolver = (foodId: string) => Food | undefined;

async function foodResolverFor(userId: string): Promise<FoodResolver> {
  const userFoods = await getUserFoodMap(userId);

  return (foodId) => getFood(foodId) ?? userFoods.get(foodId);
}

function toView(recipe: RecipeRecord, resolveFood: FoodResolver): RecipeView {
  return {
    id: recipe.id,
    name: recipe.name,
    servings: recipe.servings,
    ingredients: recipe.ingredients.flatMap(({ foodId, grams }) => {
      const food = resolveFood(foodId);
      return food ? [{ food, grams }] : [];
    }),
  };
}

export async function getRecipesForUser(userId: string): Promise<RecipeView[]> {
  const [recipes, resolveFood] = await Promise.all([repo.findRecipesByUser(userId), foodResolverFor(userId)]);
  return recipes.map((recipe) => toView(recipe, resolveFood));
}

async function assertOwner(id: string, userId: string) {
  const recipe = await repo.findRecipeOwner(id);
  if (!recipe || recipe.userId !== userId) {
    throw new ServerError("NOT_FOUND", "Rețeta nu a fost găsită");
  }
}

export async function saveRecipeForUser(userId: string, input: SaveRecipeInput): Promise<RecipeView> {
  const parsed = saveRecipeSchema.parse(input);
  const resolveFood = await foodResolverFor(userId);
  const unknown = parsed.ingredients.find((ingredient) => !resolveFood(ingredient.foodId));
  if (unknown) {
    throw new ServerError("BAD_REQUEST", "Rețeta conține un aliment necunoscut");
  }

  const data = { name: parsed.name, servings: parsed.servings, ingredients: parsed.ingredients };
  if (parsed.id) {
    await assertOwner(parsed.id, userId);
    return toView(await repo.updateRecipe(parsed.id, data), resolveFood);
  }

  if ((await repo.countRecipesByUser(userId)) >= MAX_RECIPES_PER_USER) {
    throw new ServerError("BAD_REQUEST", `Poți salva cel mult ${MAX_RECIPES_PER_USER} de rețete`);
  }
  return toView(await repo.createRecipe(userId, data), resolveFood);
}

export async function deleteRecipeForUser(userId: string, id: string): Promise<{ id: string }> {
  await assertOwner(id, userId);
  await repo.deleteRecipe(id);
  return { id };
}
