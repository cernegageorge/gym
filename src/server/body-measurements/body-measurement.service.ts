import * as repo from "./body-measurement.repository";
import { MEASUREMENT_FIELDS, type MeasurementField, type MeasurementInput } from "./body-measurement.fields";

import { ServerError } from "@/server/errors";

export { MEASUREMENT_FIELDS, type MeasurementField, type MeasurementInput } from "./body-measurement.fields";

export function listMeasurements(userId: string) {
  return repo.findMeasurements(userId);
}

export async function addMeasurement(userId: string, input: MeasurementInput) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.measuredAt)) throw new ServerError("BAD_REQUEST", "Data nu e validă.");
  const measuredAt = new Date(`${input.measuredAt}T00:00:00Z`);
  if (Number.isNaN(measuredAt.getTime()) || measuredAt.getTime() > Date.now() + 24 * 3600 * 1000) {
    throw new ServerError("BAD_REQUEST", "Data nu poate fi în viitor.");
  }

  const values: Partial<Record<MeasurementField, number>> = {};
  for (const [field, rule] of Object.entries(MEASUREMENT_FIELDS) as [MeasurementField, (typeof MEASUREMENT_FIELDS)[MeasurementField]][]) {
    const value = input[field];
    if (value == null) continue;
    if (!Number.isFinite(value) || value < rule.min || value > rule.max) {
      throw new ServerError("BAD_REQUEST", `${rule.label}: trece o valoare între ${rule.min} și ${rule.max} ${rule.unit}.`);
    }
    values[field] = Math.round(value * 10) / 10;
  }

  const note = input.note?.trim().slice(0, 1000) || null;
  if (Object.keys(values).length === 0 && !note) {
    throw new ServerError("BAD_REQUEST", "Completează cel puțin o măsurătoare sau o notiță.");
  }

  return repo.createMeasurement({ userId, measuredAt, note, ...values });
}

export async function removeMeasurement(userId: string, id: string) {
  if ((await repo.deleteMeasurement(userId, id)) === 0) throw new ServerError("NOT_FOUND", "Înregistrarea nu a fost găsită.");
}

/** The most recent weight the user logged, or null when they never logged one. */
export async function getLatestWeight(userId: string): Promise<{ kg: number; measuredAt: string } | null> {
  const withWeight = (await repo.findMeasurements(userId)).filter((record) => record.weightKg != null);
  const last = withWeight.at(-1);
  return last ? { kg: last.weightKg as number, measuredAt: last.measuredAt.toISOString().slice(0, 10) } : null;
}
