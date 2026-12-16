import { checkNutrition, energyFromMacros, energyKcal, type LabelValues, type NutritionField } from "@/entities/food/lib/nutrition-checks";

// Reads the nutrition table out of the text recognised on a label photo (Romanian or English labels).
// It takes the first value of each row, which on EU labels is the "per 100 g / 100 ml" column.
// The result is always shown to the user to check and correct before it is used.

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

// Row names, checked in this order: "din care acizi grași saturați" before "grăsimi", "din care zaharuri" before "glucide".
const ROWS: ReadonlyArray<{ field: Exclude<NutritionField, "kcal" | "kj">; pattern: RegExp }> = [
  { field: "satFat", pattern: /saturat|saturate/ },
  { field: "sugars", pattern: /zahar|sugar/ },
  { field: "fat", pattern: /grasim|grasimi|lipide|\bfat\b/ },
  { field: "carbs", pattern: /glucid|carbohidrat|carbohydrate|hidrati de carbon/ },
  { field: "fibre", pattern: /fibr|fiber|fibre/ },
  { field: "protein", pattern: /protein/ },
  { field: "salt", pattern: /\bsare\b|\bsalt\b/ },
];

const NUMBER = /(<\s*)?(\d+(?:[.,]\d+)?)(\s*(?:mg|g|q)\b)?/g;

interface Reading {
  value: number;
  /** The digits as read, when no unit follows them and they end in 9: OCR often reads a "g" stuck to the number as "9" */
  gAsNine: string | null;
  traces: boolean;
}

/** Numbers on a line, in order; "<0,5" (traces) counts as 0. */
function readingsOf(line: string): Reading[] {
  const readings: Reading[] = [];
  for (const match of line.matchAll(NUMBER)) {
    const value = Number(match[2].replace(",", "."));
    if (!Number.isFinite(value)) continue;
    const gAsNine = !match[3] && match[2].length > 1 && match[2].endsWith("9") ? match[2] : null;
    readings.push({ value: match[1] ? 0 : value, gAsNine, traces: Boolean(match[1]) });
  }
  return readings;
}

function withoutLastDigit(digits: string): number {
  return Number(digits.slice(0, -1).replace(/[.,]$/, "").replace(",", "."));
}

/** A reading that only makes sense with its last "9" being a "g": over 100 g per 100 g, or three decimals. */
function isClearlyGAsNine(reading: Reading): boolean {
  if (!reading.gAsNine) return false;
  const decimals = reading.gAsNine.split(/[.,]/)[1]?.length ?? 0;
  return reading.value > 100 || decimals >= 3;
}

/** The number written just before `unit` on the line ("1046 kJ" → 1046), or null. */
function valueBeforeUnit(line: string, unit: "kj" | "kcal"): number | null {
  const match = line.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${unit}\\b`));
  return match ? Number(match[1].replace(",", ".")) : null;
}

// OCR often reads "O" for "0" and "l"/"I" for "1" inside numbers.
function fixDigits(line: string): string {
  return line.replace(/(?<=\d)[oO](?=\d|\b)/g, "0").replace(/(?<=\d)[lI](?=\d)/g, "1");
}

type RowField = Exclude<NutritionField, "kcal" | "kj">;

/** Gap between the label's kcal and the kcal worked out from the macronutrients. */
function energyGap(values: LabelValues): number {
  const kcal = energyKcal(values);
  const fromMacros = energyFromMacros(values);
  return kcal === null || fromMacros === null ? 0 : Math.abs(kcal - fromMacros);
}

/**
 * When the values read do not add up, OCR may have dropped a decimal comma ("9,5" → "95"). Tries each whole value
 * divided by 10 and keeps the combination that passes every check and is closest to the label's energy.
 * The values read are kept when they already agree, or when no combination does.
 */
function repairLostCommas(values: LabelValues, readings: Map<NutritionField, Reading>): LabelValues {
  if (checkNutrition(values).length === 0) return values;

  const fields = [...readings.keys()].filter(
    (field): field is RowField => field !== "kcal" && field !== "kj" && values[field] !== null && values[field]! >= 10 && Number.isInteger(values[field]),
  );
  if (fields.length === 0) return values;

  let best: { values: LabelValues; gap: number; changes: number } | null = null;
  for (let mask = 1; mask < 1 << fields.length; mask++) {
    const candidate = { ...values };
    let changes = 0;
    fields.forEach((field, index) => {
      if (mask & (1 << index)) {
        candidate[field] = values[field]! / 10;
        changes++;
      }
    });
    if (checkNutrition(candidate).length > 0) continue;
    const gap = energyGap(candidate);
    if (!best || gap < best.gap || (gap === best.gap && changes < best.changes)) best = { values: candidate, gap, changes };
  }

  return best?.values ?? values;
}

export function parseNutritionLabel(text: string): LabelValues {
  const values: LabelValues = {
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

  const rowReadings = new Map<NutritionField, Reading>();

  const lines = normalize(text)
    .split(/\r?\n/)
    .map((line) => fixDigits(line.trim()))
    .filter((line) => line.length > 0);

  for (const line of lines) {
    if (/energ|kcal|\bkj\b/.test(line)) {
      values.kj ??= valueBeforeUnit(line, "kj");
      values.kcal ??= valueBeforeUnit(line, "kcal");
      continue;
    }

    const row = ROWS.find(({ pattern }) => pattern.test(line));
    if (!row || values[row.field] !== null) continue;

    // Only what follows the row name, so a number in the name ("omega 3") is not taken for the value.
    const nameEnd = line.search(row.pattern);
    const [first] = readingsOf(line.slice(nameEnd));
    if (first !== undefined) {
      values[row.field] = first.value;
      rowReadings.set(row.field, first);
    }
  }

  // The same font prints every row, so when one value clearly ends in a "g" read as "9", the others do too.
  if ([...rowReadings.values()].some(isClearlyGAsNine)) {
    for (const [field, reading] of rowReadings) {
      if (reading.gAsNine && !reading.traces) values[field] = withoutLastDigit(reading.gAsNine);
    }
  }

  return repairLostCommas(values, rowReadings);
}
