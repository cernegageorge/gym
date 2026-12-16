import { z } from "zod";

import * as repo from "./user-food.repository";

import type { Food } from "@/entities/food/types/food.types";

import { ServerError } from "@/server/errors";
import { checkNutrition } from "@/entities/food/lib/nutrition-checks";

/**
 * Packaged products a user added from a barcode or a label photo. The caller passes the id of the user it
 * authenticated itself. They are served as foods with the id "user-<id>", so recipes can use them.
 */
export const MAX_USER_FOODS = 500;
export const USER_FOOD_PREFIX = "user-";

const per100g = z.number().min(0).max(100);

export const saveUserFoodSchema = z.object({
  barcode: z
    .string()
    .regex(/^\d{8,14}$/)
    .nullable(),
  name: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(80).nullable(),
  kcal: z.number().min(0).max(900),
  protein: per100g,
  carbs: per100g,
  fat: per100g,
  sugars: per100g.nullable(),
  fibre: per100g.nullable(),
  satFat: per100g.nullable(),
  salt: per100g.nullable(),
  servingGrams: z.number().positive().max(5000).nullable(),
  source: z.enum(["openfoodfacts", "label"]),
});

export type SaveUserFoodInput = z.infer<typeof saveUserFoodSchema>;

export function toFood(record: repo.UserFoodRecord): Food {
  return {
    id: `${USER_FOOD_PREFIX}${record.id}`,
    name: record.brand ? `${record.name} (${record.brand})` : record.name,
    group: "Produsele mele",
    kcal: record.kcal,
    protein: record.protein,
    carbs: record.carbs,
    fat: record.fat,
    sugars: record.sugars,
    fibre: record.fibre,
    satFat: record.satFat,
    salt: record.salt,
    portions: record.servingGrams ? [{ label: "1 porție", grams: record.servingGrams }] : [],
  };
}

export async function getUserFoods(userId: string): Promise<Food[]> {
  return (await repo.findUserFoods(userId)).map(toFood);
}

/** The user's foods by food id ("user-…"), for resolving recipe ingredients. */
export async function getUserFoodMap(userId: string): Promise<Map<string, Food>> {
  return new Map((await getUserFoods(userId)).map((food) => [food.id, food]));
}

export async function saveUserFood(userId: string, input: SaveUserFoodInput): Promise<Food> {
  const parsed = saveUserFoodSchema.parse(input);

  // The client shows these checks before saving; values that are still inconsistent are refused here too.
  const blocking = checkNutrition({ ...parsed, kj: null }).filter((issue) => issue.code !== "energy_mismatch");
  if (blocking.length > 0) {
    throw new ServerError("BAD_REQUEST", "Valorile nutriționale nu sunt coerente. Verifică-le pe etichetă.");
  }

  const isUpdate = parsed.barcode !== null && (await repo.findUserFoods(userId)).some((food) => food.barcode === parsed.barcode);
  if (!isUpdate && (await repo.countUserFoods(userId)) >= MAX_USER_FOODS) {
    throw new ServerError("BAD_REQUEST", `Poți păstra cel mult ${MAX_USER_FOODS} de produse`);
  }

  return toFood(await repo.upsertUserFood(userId, parsed));
}

export async function deleteUserFood(userId: string, foodId: string): Promise<{ id: string }> {
  const id = foodId.startsWith(USER_FOOD_PREFIX) ? foodId.slice(USER_FOOD_PREFIX.length) : foodId;
  const food = await repo.findUserFood(id);

  if (!food || food.userId !== userId) {
    throw new ServerError("NOT_FOUND", "Produsul nu a fost găsit");
  }

  await repo.deleteUserFood(id);

  return { id: foodId };
}
