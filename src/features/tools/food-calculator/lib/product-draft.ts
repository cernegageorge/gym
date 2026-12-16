import type { Food } from "@/entities/food/types/food.types";
import type { LabelValues } from "@/entities/food/lib/nutrition-checks";

/** A packaged product found by barcode or read from a label photo, before the user has checked its values. */
export interface ProductDraft {
  barcode: string | null;
  name: string;
  brand: string | null;
  servingGrams: number | null;
  values: LabelValues;
  source: "openfoodfacts" | "label";
  sourceUrl?: string;
  imageUrl?: string | null;
}

export const EMPTY_VALUES: LabelValues = {
  kcal: null,
  kj: null,
  fat: null,
  satFat: null,
  carbs: null,
  sugars: null,
  fibre: null,
  protein: null,
  salt: null,
};

/** A checked product as a food for the calculator, when it is not saved to the account ("tmp-" id). */
export function draftToFood(draft: ProductDraft, kcal: number): Food {
  return {
    id: `tmp-${Date.now().toString(36)}`,
    name: draft.brand ? `${draft.name} (${draft.brand})` : draft.name,
    group: "Produse scanate",
    kcal,
    protein: draft.values.protein,
    carbs: draft.values.carbs,
    fat: draft.values.fat,
    sugars: draft.values.sugars,
    fibre: draft.values.fibre,
    satFat: draft.values.satFat,
    salt: draft.values.salt,
    portions: draft.servingGrams ? [{ label: "1 porție", grams: draft.servingGrams }] : [],
  };
}
