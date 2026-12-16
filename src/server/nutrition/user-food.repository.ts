import { prisma } from "@/server/db";

export interface UserFoodInput {
  barcode: string | null;
  name: string;
  brand: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugars: number | null;
  fibre: number | null;
  satFat: number | null;
  salt: number | null;
  servingGrams: number | null;
  source: string;
}

export function findUserFoods(userId: string) {
  return prisma.userFood.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } });
}

export function countUserFoods(userId: string) {
  return prisma.userFood.count({ where: { userId } });
}

export function findUserFood(id: string) {
  return prisma.userFood.findUnique({ where: { id } });
}

/** Creates the food, or updates the user's food with the same barcode. */
export function upsertUserFood(userId: string, input: UserFoodInput) {
  if (input.barcode) {
    return prisma.userFood.upsert({
      where: { userId_barcode: { userId, barcode: input.barcode } },
      create: { userId, ...input },
      update: input,
    });
  }

  return prisma.userFood.create({ data: { userId, ...input } });
}

export function deleteUserFood(id: string) {
  return prisma.userFood.delete({ where: { id } });
}

export type UserFoodRecord = Awaited<ReturnType<typeof findUserFood>> & {};
