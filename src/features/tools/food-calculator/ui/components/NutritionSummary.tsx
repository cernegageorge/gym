"use client";

import Link from "next/link";
import { useI18n } from "locales/client";

import type { NutritionTotals } from "@/entities/food/types/food.types";

import { formatNumber } from "@/features/tools/food-calculator/lib/food-calculator";
import { divideNutrition, macroEnergySplit, per100g } from "@/entities/food/lib/nutrition";

interface NutritionSummaryProps {
  totals: NutritionTotals;
  servings: number;
  dailyTarget: number | null;
  onDailyTargetChange: (value: number | null) => void;
  calorieCalculatorHref: string;
}

const MACRO_COLORS = { protein: "bg-[#4F8EF7]", carbs: "bg-[#25CB78]", fat: "bg-[#F59E0B]" } as const;

export function NutritionSummary({ totals, servings, dailyTarget, onDailyTargetChange, calorieCalculatorHref }: NutritionSummaryProps) {
  const t = useI18n();
  const perServing = divideNutrition(totals, servings);
  const per100 = per100g(totals);
  const split = macroEnergySplit(totals);

  const columns = [
    { key: "serving", label: t("tools.food-calculator.per_serving"), values: perServing },
    { key: "total", label: t("tools.food-calculator.total"), values: totals },
    { key: "100g", label: t("tools.food-calculator.per_100g"), values: per100 },
  ];

  const rows: { key: keyof NutritionTotals; label: string; digits: number }[] = [
    { key: "protein", label: t("tools.food-calculator.protein"), digits: 1 },
    { key: "carbs", label: t("tools.food-calculator.carbs"), digits: 1 },
    { key: "sugars", label: t("tools.food-calculator.sugars"), digits: 1 },
    { key: "fat", label: t("tools.food-calculator.fat"), digits: 1 },
    { key: "satFat", label: t("tools.food-calculator.sat_fat"), digits: 1 },
    { key: "fibre", label: t("tools.food-calculator.fibre"), digits: 1 },
    { key: "salt", label: t("tools.food-calculator.salt"), digits: 2 },
  ];

  const percentOfTarget = dailyTarget ? Math.round((perServing.kcal / dailyTarget) * 100) : null;

  return (
    <div className="rounded-2xl border-2 border-[#4F8EF7]/30 dark:border-[#4F8EF7]/20 bg-gradient-to-br from-[#4F8EF7]/10 to-[#25CB78]/10 dark:from-[#4F8EF7]/5 dark:to-[#25CB78]/5 p-5 sm:p-6">
      <h2 className="text-xl font-bold text-base-content mb-4">{t("tools.food-calculator.totals_title")}</h2>

      <div className="grid grid-cols-3 gap-3 mb-5">
        {columns.map((column) => (
          <div className="rounded-xl bg-base-100/70 dark:bg-base-100/30 border border-base-content/10 p-3 text-center" key={column.key}>
            <div className="text-xs font-medium text-base-content/60">{column.label}</div>
            <div className="text-2xl font-bold text-base-content">{formatNumber(column.values.kcal)}</div>
            <div className="text-xs text-base-content/60">{t("tools.food-calculator.kcal")}</div>
          </div>
        ))}
      </div>

      <div className="mb-5">
        <div className="text-sm font-semibold text-base-content mb-2">{t("tools.food-calculator.energy_split")}</div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-base-content/10">
          {(["protein", "carbs", "fat"] as const).map((key) => (
            <div className={MACRO_COLORS[key]} key={key} style={{ width: `${split[key]}%` }} />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
          {(["protein", "carbs", "fat"] as const).map((key) => (
            <span className="inline-flex items-center gap-1" key={key}>
              <span className={`inline-block w-2.5 h-2.5 rounded-full ${MACRO_COLORS[key]}`} />
              {t(`tools.food-calculator.${key}`)} {formatNumber(split[key])}%
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table table-sm">
          <thead>
            <tr>
              <th />
              {columns.map((column) => (
                <th className="text-right" key={column.key}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td className="text-base-content/80">{row.label}</td>
                {columns.map((column) => (
                  <td className="text-right tabular-nums" key={column.key}>
                    {formatNumber(column.values[row.key], row.digits)} g
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-base-content/60">{t("tools.food-calculator.grams_total", { grams: formatNumber(totals.grams) })}</p>

      <div className="mt-5 pt-4 border-t border-base-content/10">
        <label className="block text-sm font-semibold text-base-content mb-2" htmlFor="daily-target">
          {t("tools.food-calculator.daily_target")}
        </label>
        <input
          className="input input-bordered input-sm w-36 rounded-lg"
          id="daily-target"
          inputMode="numeric"
          min={0}
          onChange={(event) => onDailyTargetChange(Number(event.target.value) > 0 ? Number(event.target.value) : null)}
          placeholder={t("tools.food-calculator.daily_target_placeholder")}
          type="number"
          value={dailyTarget ?? ""}
        />
        <p className="mt-1 text-xs text-base-content/60">
          {t("tools.food-calculator.daily_target_hint")}{" "}
          <Link className="link link-primary" href={calorieCalculatorHref}>
            {t("tools.food-calculator.daily_target_link")}
          </Link>
        </p>
        {percentOfTarget !== null && totals.kcal > 0 && (
          <p className="mt-3 text-sm font-semibold text-base-content">{t("tools.food-calculator.of_target", { percent: percentOfTarget })}</p>
        )}
      </div>
    </div>
  );
}
