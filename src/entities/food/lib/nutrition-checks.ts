// Consistency checks for nutrition values per 100 g, read from a label photo or from Open Food Facts.
// They catch reading errors (a misread digit, a value from the wrong column) before a product is used.

export interface LabelValues {
  kcal: number | null;
  kj: number | null;
  fat: number | null;
  satFat: number | null;
  carbs: number | null;
  sugars: number | null;
  fibre: number | null;
  protein: number | null;
  salt: number | null;
}

export type NutritionField = keyof LabelValues;

export type NutritionIssueCode =
  | "missing"
  | "energy_mismatch"
  | "kj_kcal_mismatch"
  | "satfat_over_fat"
  | "sugars_over_carbs"
  | "sum_over_100"
  | "kcal_too_high"
  | "negative";

export interface NutritionIssue {
  code: NutritionIssueCode;
  /** Fields to highlight */
  fields: NutritionField[];
}

export const REQUIRED_FIELDS: NutritionField[] = ["kcal", "fat", "carbs", "protein"];

const KJ_PER_KCAL = 4.184;

/** kcal, or the kcal worked out from kJ when only kJ is known. */
export function energyKcal(values: LabelValues): number | null {
  if (values.kcal !== null) return values.kcal;
  if (values.kj !== null) return Math.round(values.kj / KJ_PER_KCAL);
  return null;
}

/** Energy from the macronutrients, with the EU label factors (Regulation 1169/2011, Annex XIV). */
export function energyFromMacros(values: LabelValues): number | null {
  if (values.protein === null || values.carbs === null || values.fat === null) return null;
  return 4 * values.protein + 4 * values.carbs + 9 * values.fat + 2 * (values.fibre ?? 0);
}

/**
 * Problems found in `values`. Empty when the values are complete and consistent. Tolerances follow
 * how labels are rounded: energy within 15% (or 15 kcal) of the macros, kJ within 5% (or 5 kcal) of kcal.
 */
export function checkNutrition(values: LabelValues): NutritionIssue[] {
  const issues: NutritionIssue[] = [];
  const kcal = energyKcal(values);

  const missing = REQUIRED_FIELDS.filter((field) => (field === "kcal" ? kcal === null : values[field] === null));
  if (missing.length > 0) issues.push({ code: "missing", fields: missing });

  const negative = (Object.keys(values) as NutritionField[]).filter((field) => (values[field] ?? 0) < 0);
  if (negative.length > 0) issues.push({ code: "negative", fields: negative });

  if (kcal !== null && kcal > 900) issues.push({ code: "kcal_too_high", fields: ["kcal"] });

  if (values.kcal !== null && values.kj !== null) {
    const fromKj = values.kj / KJ_PER_KCAL;
    if (Math.abs(fromKj - values.kcal) > Math.max(values.kcal * 0.05, 5)) {
      issues.push({ code: "kj_kcal_mismatch", fields: ["kj", "kcal"] });
    }
  }

  const fromMacros = energyFromMacros(values);
  if (kcal !== null && fromMacros !== null && Math.abs(fromMacros - kcal) > Math.max(kcal * 0.15, 15)) {
    issues.push({ code: "energy_mismatch", fields: ["kcal", "fat", "carbs", "protein"] });
  }

  if (values.satFat !== null && values.fat !== null && values.satFat > values.fat + 0.05) {
    issues.push({ code: "satfat_over_fat", fields: ["satFat", "fat"] });
  }

  if (values.sugars !== null && values.carbs !== null && values.sugars > values.carbs + 0.05) {
    issues.push({ code: "sugars_over_carbs", fields: ["sugars", "carbs"] });
  }

  const sum = (values.fat ?? 0) + (values.carbs ?? 0) + (values.protein ?? 0) + (values.fibre ?? 0) + (values.salt ?? 0);
  if (sum > 101) issues.push({ code: "sum_over_100", fields: ["fat", "carbs", "protein", "fibre", "salt"] });

  return issues;
}
