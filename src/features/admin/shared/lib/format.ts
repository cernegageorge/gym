import { WorkoutSetType } from "@prisma/client";

const TIME_ZONE = "Europe/Bucharest";

const dateFormat = new Intl.DateTimeFormat("ro-RO", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const dateTimeFormat = new Intl.DateTimeFormat("ro-RO", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const numberFormat = new Intl.NumberFormat("ro-RO");

export const formatDate = (date: Date | string | null | undefined) => (date ? dateFormat.format(new Date(date)) : "–");
export const formatDateTime = (date: Date | string | null | undefined) => (date ? dateTimeFormat.format(new Date(date)) : "–");
export const formatNumber = (value: number) => numberFormat.format(value);

/** "1 h 05 min", "12 min", "45 s"; "–" when unknown. */
export function formatDuration(seconds: number | null | undefined) {
  if (!seconds) return "–";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, "0")} min`;
  if (minutes > 0) return `${minutes} min`;
  return `${seconds} s`;
}

/** "3 zile în urmă" style distance from now, for last activity. */
export function formatRelative(date: Date | string | null | undefined) {
  if (!date) return "niciodată";
  const days = Math.floor((Date.now() - new Date(date).getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "azi";
  if (days === 1) return "ieri";
  if (days < 30) return `acum ${days} zile`;
  if (days < 365) return `acum ${Math.floor(days / 30)} luni`;
  return `acum ${Math.floor(days / 365)} ani`;
}

interface SetValues {
  types: WorkoutSetType[];
  valuesInt: number[];
  valuesSec: number[];
  units: string[];
}

/** One set as text, e.g. "10 rep. · 40 kg", "45 s", "greutatea corpului · 12 rep.". */
export function formatSet({ types, valuesInt, valuesSec, units }: SetValues) {
  const parts = types.map((type, column) => {
    const value = valuesInt[column];
    switch (type) {
      case WorkoutSetType.REPS:
        return value != null ? `${value} rep.` : null;
      case WorkoutSetType.WEIGHT:
        return value != null ? `${value} ${units[column] ?? "kg"}` : null;
      case WorkoutSetType.TIME: {
        const seconds = valuesSec[column];
        return seconds != null ? formatDuration(seconds) : null;
      }
      case WorkoutSetType.BODYWEIGHT:
        return "greutatea corpului";
      default:
        return null;
    }
  });
  return parts.filter(Boolean).join(" · ") || "–";
}
