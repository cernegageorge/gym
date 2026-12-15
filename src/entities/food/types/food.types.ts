/** Nutrients per 100 g of a food, as in the CIQUAL table (null when the table has no value) */
export interface NutrientsPer100g {
  kcal: number;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  sugars: number | null;
  fibre: number | null;
  satFat: number | null;
  salt: number | null;
}

export interface FoodPortion {
  label: string;
  grams: number;
}

export interface Food extends NutrientsPer100g {
  id: string;
  name: string;
  group: string;
  portions: FoodPortion[];
}

/** A food with the quantity used in a meal or a recipe */
export interface FoodQuantity {
  food: NutrientsPer100g;
  grams: number;
}

export interface NutritionTotals {
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugars: number;
  fibre: number;
  satFat: number;
  salt: number;
}

export interface RecipeIngredientView {
  food: Food;
  grams: number;
}

export interface RecipeView {
  id: string;
  name: string;
  servings: number;
  ingredients: RecipeIngredientView[];
  /** Ready-made recipes only */
  category?: string;
  description?: string;
  steps?: string[];
}
