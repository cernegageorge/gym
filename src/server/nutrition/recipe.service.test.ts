import { beforeEach, describe, expect, it, vi } from "vitest";

const repoMock = vi.hoisted(() => ({
  findRecipesByUser: vi.fn(),
  countRecipesByUser: vi.fn(),
  findRecipeOwner: vi.fn(),
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
}));

vi.mock("@/server/nutrition/recipe.repository", () => repoMock);
vi.mock("@/server/nutrition/food-catalog", () => ({
  getFood: (id: string) =>
    id === "ciqual-1"
      ? { id, name: "Orez", group: "", kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, sugars: 0, fibre: 0, satFat: 0, salt: 0, portions: [] }
      : null,
}));

import { MAX_RECIPES_PER_USER, deleteRecipeForUser, getRecipesForUser, saveRecipeForUser } from "./recipe.service";

const ALICE = "user-alice";
const MALLORY = "user-mallory";
const input = { name: "Orez fiert", servings: 2, ingredients: [{ foodId: "ciqual-1", grams: 300 }] };
const record = (overrides = {}) => ({
  id: "recipe-1",
  userId: ALICE,
  name: "Orez fiert",
  servings: 2,
  ingredients: [{ id: "i1", recipeId: "recipe-1", foodId: "ciqual-1", grams: 300, order: 0 }],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("saveRecipeForUser", () => {
  it("creates a recipe for the caller", async () => {
    repoMock.countRecipesByUser.mockResolvedValue(0);
    repoMock.createRecipe.mockResolvedValue(record());

    const view = await saveRecipeForUser(ALICE, input);

    expect(repoMock.createRecipe).toHaveBeenCalledWith(ALICE, input);
    expect(view.ingredients[0].food.name).toBe("Orez");
  });

  it("refuses a food the catalog does not know", async () => {
    await expect(saveRecipeForUser(ALICE, { ...input, ingredients: [{ foodId: "ciqual-999", grams: 10 }] })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    expect(repoMock.createRecipe).not.toHaveBeenCalled();
  });

  it("refuses invalid input", async () => {
    await expect(saveRecipeForUser(ALICE, { ...input, ingredients: [] })).rejects.toThrow();
    await expect(saveRecipeForUser(ALICE, { ...input, servings: 0 })).rejects.toThrow();
  });

  it("refuses a new recipe over the limit", async () => {
    repoMock.countRecipesByUser.mockResolvedValue(MAX_RECIPES_PER_USER);
    await expect(saveRecipeForUser(ALICE, input)).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("updates only the caller's own recipe", async () => {
    repoMock.findRecipeOwner.mockResolvedValue({ userId: ALICE });
    repoMock.updateRecipe.mockResolvedValue(record());
    await saveRecipeForUser(ALICE, { ...input, id: "recipe-1" });
    expect(repoMock.updateRecipe).toHaveBeenCalledWith("recipe-1", input);

    await expect(saveRecipeForUser(MALLORY, { ...input, id: "recipe-1" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(repoMock.updateRecipe).toHaveBeenCalledTimes(1);
  });
});

describe("deleteRecipeForUser", () => {
  it("deletes the caller's recipe and refuses someone else's", async () => {
    repoMock.findRecipeOwner.mockResolvedValue({ userId: ALICE });
    await expect(deleteRecipeForUser(ALICE, "recipe-1")).resolves.toEqual({ id: "recipe-1" });
    await expect(deleteRecipeForUser(MALLORY, "recipe-1")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(repoMock.deleteRecipe).toHaveBeenCalledTimes(1);
  });
});

describe("getRecipesForUser", () => {
  it("skips ingredients whose food left the catalog", async () => {
    repoMock.findRecipesByUser.mockResolvedValue([
      record({ ingredients: [...record().ingredients, { id: "i2", recipeId: "recipe-1", foodId: "gone", grams: 5, order: 1 }] }),
    ]);
    const [recipe] = await getRecipesForUser(ALICE);
    expect(recipe.ingredients).toHaveLength(1);
  });
});
