import { prisma } from "@/server/db";

export interface RecipeInput {
  name: string;
  servings: number;
  ingredients: { foodId: string; grams: number }[];
}

const recipeInclude = { ingredients: { orderBy: { order: "asc" as const } } };

export function findRecipesByUser(userId: string) {
  return prisma.recipe.findMany({ where: { userId }, include: recipeInclude, orderBy: { updatedAt: "desc" } });
}

export function countRecipesByUser(userId: string) {
  return prisma.recipe.count({ where: { userId } });
}

export function findRecipeOwner(id: string) {
  return prisma.recipe.findUnique({ where: { id }, select: { userId: true } });
}

function ingredientRows(ingredients: RecipeInput["ingredients"]) {
  return ingredients.map((ingredient, order) => ({ foodId: ingredient.foodId, grams: ingredient.grams, order }));
}

export function createRecipe(userId: string, input: RecipeInput) {
  return prisma.recipe.create({
    data: { userId, name: input.name, servings: input.servings, ingredients: { create: ingredientRows(input.ingredients) } },
    include: recipeInclude,
  });
}

/** Replaces the name, servings and every ingredient in one transaction */
export function updateRecipe(id: string, input: RecipeInput) {
  return prisma.$transaction(async (tx) => {
    await tx.recipeIngredient.deleteMany({ where: { recipeId: id } });
    return tx.recipe.update({
      where: { id },
      data: { name: input.name, servings: input.servings, ingredients: { create: ingredientRows(input.ingredients) } },
      include: recipeInclude,
    });
  });
}

export function deleteRecipe(id: string) {
  return prisma.recipe.delete({ where: { id } });
}
