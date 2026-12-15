"use client";

import { X } from "lucide-react";
import { useI18n } from "locales/client";

import { formatNumber, itemGrams, type CalculatorItem } from "@/features/tools/food-calculator/lib/food-calculator";

interface IngredientRowProps {
  item: CalculatorItem;
  onChange: (item: CalculatorItem) => void;
  onRemove: () => void;
}

export function IngredientRow({ item, onChange, onRemove }: IngredientRowProps) {
  const t = useI18n();
  const grams = itemGrams(item);
  const kcal = (item.food.kcal * grams) / 100;

  const changePortion = (portionIndex: number) => {
    // Keep the same weight when switching to grams, start from 1 portion otherwise
    onChange({ ...item, portionIndex, amount: portionIndex < 0 ? Math.round(grams) || 100 : 1 });
  };

  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 py-3 border-b border-base-content/10 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-base-content">{item.food.name}</p>
        <p className="text-xs text-base-content/60">
          {formatNumber(grams)} g · {formatNumber(kcal)} {t("tools.food-calculator.kcal")}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label={t("tools.food-calculator.quantity")}
          className="input input-bordered input-sm w-20 rounded-lg"
          inputMode="decimal"
          min={0}
          onChange={(event) => onChange({ ...item, amount: Number(event.target.value.replace(",", ".")) || 0 })}
          step={item.portionIndex < 0 ? 10 : 0.5}
          type="number"
          value={item.amount || ""}
        />
        <select
          aria-label={t("tools.food-calculator.quantity")}
          className="select select-bordered select-sm rounded-lg max-w-[11rem]"
          onChange={(event) => changePortion(Number(event.target.value))}
          value={item.portionIndex}
        >
          <option value={-1}>{t("tools.food-calculator.unit_grams")}</option>
          {item.food.portions.map((portion, index) => (
            <option key={portion.label} value={index}>
              {portion.label} ({formatNumber(portion.grams)} g)
            </option>
          ))}
        </select>
        <button
          aria-label={t("tools.food-calculator.remove")}
          className="btn btn-ghost btn-sm btn-square"
          onClick={onRemove}
          title={t("tools.food-calculator.remove")}
          type="button"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </li>
  );
}
