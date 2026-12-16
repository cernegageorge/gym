/** Every value a user can log, with the range accepted (anything outside is a typo). */
export const MEASUREMENT_FIELDS = {
  weightKg: { label: "Greutate", unit: "kg", min: 20, max: 350 },
  bodyFatPct: { label: "Grăsime corporală", unit: "%", min: 2, max: 75 },
  waistCm: { label: "Talie", unit: "cm", min: 30, max: 250 },
  abdomenCm: { label: "Abdomen (la buric)", unit: "cm", min: 30, max: 250 },
  hipsCm: { label: "Șolduri", unit: "cm", min: 40, max: 250 },
  chestCm: { label: "Piept", unit: "cm", min: 40, max: 250 },
  armCm: { label: "Braț", unit: "cm", min: 10, max: 100 },
  thighCm: { label: "Coapsă", unit: "cm", min: 20, max: 150 },
  calfCm: { label: "Gambă", unit: "cm", min: 15, max: 100 },
  neckCm: { label: "Gât", unit: "cm", min: 20, max: 80 },
} as const;

export type MeasurementField = keyof typeof MEASUREMENT_FIELDS;
export type MeasurementInput = { measuredAt: string; note?: string } & Partial<Record<MeasurementField, number | null>>;

export interface MeasurementRow {
  id: string;
  measuredAt: string;
  note: string | null;
  values: Partial<Record<MeasurementField, number | null>>;
}

/** Plain, serializable rows for the client (dates as YYYY-MM-DD). */
export function toMeasurementRows(
  records: ({ id: string; measuredAt: Date; note: string | null } & Partial<Record<MeasurementField, number | null>>)[],
): MeasurementRow[] {
  const fields = Object.keys(MEASUREMENT_FIELDS) as MeasurementField[];
  return records.map((record) => ({
    id: record.id,
    measuredAt: record.measuredAt.toISOString().slice(0, 10),
    note: record.note,
    values: Object.fromEntries(fields.map((field) => [field, record[field] ?? null])),
  }));
}
