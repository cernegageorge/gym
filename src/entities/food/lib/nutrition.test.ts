import { describe, expect, it } from "vitest";

import { divideNutrition, macroEnergySplit, per100g, sumNutrition } from "./nutrition";

const rice = { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, sugars: 0.1, fibre: 0.4, satFat: 0.1, salt: 0 };
const chicken = { kcal: 165, protein: 31, carbs: 0, fat: 3.6, sugars: null, fibre: null, satFat: 1, salt: 0.2 };

describe("sumNutrition", () => {
  it("scales each food by its grams and adds them up", () => {
    const totals = sumNutrition([
      { food: rice, grams: 200 },
      { food: chicken, grams: 150 },
    ]);
    expect(totals.grams).toBe(350);
    expect(totals.kcal).toBeCloseTo(260 + 247.5);
    expect(totals.protein).toBeCloseTo(5.4 + 46.5);
  });

  it("counts a missing nutrient as 0 and skips empty quantities", () => {
    const totals = sumNutrition([
      { food: chicken, grams: 100 },
      { food: rice, grams: 0 },
      { food: rice, grams: Number.NaN },
    ]);
    expect(totals.grams).toBe(100);
    expect(totals.sugars).toBe(0);
  });
});

describe("divideNutrition and per100g", () => {
  const totals = sumNutrition([{ food: rice, grams: 400 }]);

  it("gives the values per serving", () => {
    expect(divideNutrition(totals, 4).kcal).toBeCloseTo(130);
    expect(divideNutrition(totals, 4).grams).toBe(100);
  });

  it("gives the values per 100 g", () => {
    expect(per100g(totals).kcal).toBeCloseTo(130);
  });

  it("returns zeros for an empty recipe", () => {
    expect(per100g(sumNutrition([])).kcal).toBe(0);
    expect(divideNutrition(totals, 0).kcal).toBe(0);
  });
});

describe("macroEnergySplit", () => {
  it("splits the energy of the macronutrients", () => {
    const split = macroEnergySplit({ ...sumNutrition([]), protein: 25, carbs: 25, fat: 0 });
    expect(split).toEqual({ protein: 50, carbs: 50, fat: 0 });
  });

  it("returns zeros when there is no macronutrient", () => {
    expect(macroEnergySplit(sumNutrition([]))).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });
});
