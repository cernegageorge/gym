import { beforeEach, describe, expect, it, vi } from "vitest";

const repoMock = vi.hoisted(() => ({
  findUserFoods: vi.fn(),
  countUserFoods: vi.fn(),
  findUserFood: vi.fn(),
  upsertUserFood: vi.fn(),
  deleteUserFood: vi.fn(),
}));

vi.mock("@/server/nutrition/user-food.repository", () => repoMock);

import { MAX_USER_FOODS, deleteUserFood, saveUserFood } from "./user-food.service";

const input = {
  barcode: "5940000000011",
  name: "Iaurt grecesc",
  brand: "Exemplu",
  kcal: 97,
  protein: 9,
  carbs: 4,
  fat: 5,
  sugars: 4,
  fibre: null,
  satFat: 3.2,
  salt: 0.1,
  servingGrams: 150,
  source: "openfoodfacts" as const,
};

const record = { id: "f1", userId: "alice", createdAt: new Date(), updatedAt: new Date(), ...input };

beforeEach(() => {
  vi.clearAllMocks();
  repoMock.findUserFoods.mockResolvedValue([]);
  repoMock.countUserFoods.mockResolvedValue(0);
  repoMock.upsertUserFood.mockResolvedValue(record);
});

describe("saveUserFood", () => {
  it("saves a consistent product and serves it as a food", async () => {
    const food = await saveUserFood("alice", input);

    expect(food).toMatchObject({ id: "user-f1", name: "Iaurt grecesc (Exemplu)", kcal: 97, portions: [{ grams: 150 }] });
    expect(repoMock.upsertUserFood).toHaveBeenCalledWith("alice", input);
  });

  it("refuses inconsistent values", async () => {
    await expect(saveUserFood("alice", { ...input, satFat: 8 })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(repoMock.upsertUserFood).not.toHaveBeenCalled();
  });

  it("keeps the number of products bounded, but still updates an existing barcode", async () => {
    repoMock.countUserFoods.mockResolvedValue(MAX_USER_FOODS);
    await expect(saveUserFood("alice", input)).rejects.toMatchObject({ code: "BAD_REQUEST" });

    repoMock.findUserFoods.mockResolvedValue([record]);
    await expect(saveUserFood("alice", input)).resolves.toMatchObject({ id: "user-f1" });
  });
});

describe("deleteUserFood", () => {
  it("deletes only the user's own product", async () => {
    repoMock.findUserFood.mockResolvedValue(record);

    await expect(deleteUserFood("mallory", "user-f1")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(repoMock.deleteUserFood).not.toHaveBeenCalled();

    await expect(deleteUserFood("alice", "user-f1")).resolves.toEqual({ id: "user-f1" });
    expect(repoMock.deleteUserFood).toHaveBeenCalledWith("f1");
  });
});
