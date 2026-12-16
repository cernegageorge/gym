import { describe, expect, it } from "vitest";

import { extractGtin, isValidGtin } from "@/features/tools/food-calculator/lib/product-code";
import { parseNutritionLabel } from "@/features/tools/food-calculator/lib/label-parser";
import { checkNutrition, energyKcal, type LabelValues } from "@/entities/food/lib/nutrition-checks";

const ROMANIAN_LABEL = `Declarație nutrițională / Valori nutriționale medii la 100 g  per porție (30 g)
Valoare energetică 1569 kJ / 373 kcal  471 kJ / 112 kcal
Grăsimi 6,8 g  2,0 g
din care acizi grași saturați 1,2 g  0,4 g
Glucide 62 g  18,6 g
din care zaharuri 21 g  6,3 g
Fibre 8,1 g  2,4 g
Proteine 9,6 g  2,9 g
Sare 0,58 g  0,17 g`;

describe("parseNutritionLabel", () => {
  it("reads the per 100 g column of a Romanian label", () => {
    expect(parseNutritionLabel(ROMANIAN_LABEL)).toEqual({
      kj: 1569,
      kcal: 373,
      fat: 6.8,
      satFat: 1.2,
      carbs: 62,
      sugars: 21,
      fibre: 8.1,
      protein: 9.6,
      salt: 0.58,
    });
  });

  it("copes with missing diacritics, kJ and kcal on separate lines, traces and OCR letters in numbers", () => {
    const text = "Energie 25O kJ\n60 kcal\nGrasimi <0,5 g\nacizi grasi saturati 0,1 g\nCarbohidrati 3,4g\nzaharuri 3,4 g\nProteine 1O,2 g\nSare 0,1 g";

    expect(parseNutritionLabel(text)).toMatchObject({
      kj: 250,
      kcal: 60,
      fat: 0,
      satFat: 0.1,
      carbs: 3.4,
      sugars: 3.4,
      protein: 10.2,
      salt: 0.1,
      fibre: null,
    });
  });

  it("reads English labels", () => {
    const text = "Energy 2255kJ/540kcal\nFat 31g\nof which saturates 19g\nCarbohydrate 57g\nof which sugars 56g\nProtein 6.3g\nSalt 0.24g";

    expect(parseNutritionLabel(text)).toMatchObject({ kcal: 540, fat: 31, satFat: 19, carbs: 57, sugars: 56, protein: 6.3, salt: 0.24 });
  });

  // Texts below are what Tesseract (ron+eng) returned for rendered labels.
  it("reads a unit 'g' recognised as '9' and a lost decimal comma", () => {
    const text = [
      "Declaraţie nutrițională per 1009",
      "Valoare energetică 1046 kJ / 250 kcal",
      "Grăsimi 959",
      "din care acizi graşi saturați 589",
      "Glucide 309",
      "din care zaharuri 279",
      "Fibre 0,59",
      "Proteine 109",
      "Sare 0,259",
    ].join("\n");
    expect(parseNutritionLabel(text)).toEqual({
      kcal: 250,
      kj: 1046,
      fat: 9.5,
      satFat: 5.8,
      carbs: 30,
      sugars: 27,
      fibre: 0.5,
      protein: 10,
      salt: 0.25,
    });
  });

  it("takes the 100 g column of a two-column label", () => {
    const text = [
      "Valori nutritionale medii 100 g Portie (30 g)",
      "Energie 1935 kJ 380 kJ",
      "462 kcal 139 kcal",
      "Grăsimi 20g 6,0g",
      "- din care saturate 21g 06g",
      "Glucide 60g 18 g",
      "- din care zaharuri 22g 6,6 g",
      "Fibre 569 1,79",
      "Proteine 849 259",
      "Sare 0,729 0,22 g",
    ].join("\n");
    expect(parseNutritionLabel(text)).toEqual({
      kcal: 462,
      kj: 1935,
      fat: 20,
      satFat: 2.1,
      carbs: 60,
      sugars: 22,
      fibre: 5.6,
      protein: 8.4,
      salt: 0.72,
    });
  });

  it("keeps values that already agree, even when they end in 9", () => {
    const text = ["Energie 1674 kJ / 400 kcal", "Grăsimi 19 g", "Glucide 39 g", "Proteine 19 g"].join("\n");
    expect(parseNutritionLabel(text)).toMatchObject({ fat: 19, carbs: 39, protein: 19 });
  });

});

const values = (overrides: Partial<LabelValues>): LabelValues => ({
  kcal: 373,
  kj: 1569,
  fat: 6.8,
  satFat: 1.2,
  carbs: 62,
  sugars: 21,
  fibre: 8.1,
  protein: 9.6,
  salt: 0.58,
  ...overrides,
});

describe("checkNutrition", () => {
  it("accepts a consistent label", () => {
    expect(checkNutrition(values({}))).toEqual([]);
  });

  it("flags a misread energy value", () => {
    expect(checkNutrition(values({ kcal: 873, kj: null })).map((issue) => issue.code)).toContain("energy_mismatch");
  });

  it("flags kJ and kcal that do not match", () => {
    expect(checkNutrition(values({ kj: 1069 })).map((issue) => issue.code)).toContain("kj_kcal_mismatch");
  });

  it("flags sub-values larger than their total and sums over 100 g", () => {
    const codes = checkNutrition(values({ satFat: 12, sugars: 82, carbs: 62, fat: 6.8, protein: 40 })).map((issue) => issue.code);

    expect(codes).toEqual(expect.arrayContaining(["satfat_over_fat", "sugars_over_carbs", "sum_over_100"]));
  });

  it("asks for the required values and works kcal out of kJ", () => {
    expect(checkNutrition(values({ protein: null }))[0]).toEqual({ code: "missing", fields: ["protein"] });
    expect(energyKcal(values({ kcal: null, kj: 1569 }))).toBe(375);
  });
});

describe("extractGtin", () => {
  it("accepts barcodes with a valid check digit", () => {
    expect(isValidGtin("5901234123457")).toBe(true);
    expect(isValidGtin("5901234123458")).toBe(false);
    expect(extractGtin("5940000000011")).toBe("5940000000011");
    expect(extractGtin("96385074")).toBe("96385074");
  });

  it("reads the GTIN out of a GS1 Digital Link QR code", () => {
    expect(extractGtin("https://id.gs1.org/01/05901234123457")).toBe("5901234123457");
    expect(extractGtin("https://brand.example/01/04006381333931/10/LOT12?17=261231")).toBe("4006381333931");
  });

  it("returns null for QR codes without a product code", () => {
    expect(extractGtin("https://example.com/promo")).toBeNull();
    expect(extractGtin("12345")).toBeNull();
  });
});
