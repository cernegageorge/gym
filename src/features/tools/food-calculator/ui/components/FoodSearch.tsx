"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useI18n } from "locales/client";
import { useQuery } from "@tanstack/react-query";

import type { Food } from "@/entities/food/types/food.types";

import { formatNumber } from "@/features/tools/food-calculator/lib/food-calculator";

async function fetchFoods(query: string): Promise<Food[]> {
  const response = await fetch(`/api/foods?${new URLSearchParams({ q: query, limit: "20" })}`);
  if (!response.ok) throw new Error(`Food search failed: ${response.status}`);
  const data = (await response.json()) as { foods: Food[] };
  return data.foods;
}

const NO_FOODS: Food[] = [];

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Finds foods in the catalogue; `ownFoods` (the user's saved products) that match are listed first. */
export function FoodSearch({ onSelect, ownFoods = NO_FOODS }: { onSelect: (food: Food) => void; ownFoods?: Food[] }) {
  const t = useI18n();
  const inputId = useId();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  // Wait for a short pause in typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const { data: catalogFoods = [], isFetching } = useQuery({
    queryKey: ["foods", query],
    queryFn: () => fetchFoods(query),
    enabled: query.length >= 2,
    staleTime: 60 * 60 * 1000,
  });

  const foods = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    const own = words.length === 0 ? [] : ownFoods.filter((food) => words.every((word) => normalize(food.name).includes(word)));
    return [...own, ...catalogFoods];
  }, [query, ownFoods, catalogFoods]);

  const select = (food: Food) => {
    onSelect(food);
    setText("");
    setQuery("");
  };

  const showResults = query.length >= 2;

  return (
    <div className="relative">
      <label className="block text-sm font-semibold text-base-content mb-2" htmlFor={inputId}>
        {t("tools.food-calculator.search_label")}
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-base-content/40" />
        <input
          autoComplete="off"
          className="input input-bordered w-full pl-10 rounded-xl"
          id={inputId}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("tools.food-calculator.search_placeholder")}
          type="search"
          value={text}
        />
      </div>

      {showResults && (
        <div className="absolute z-20 mt-2 w-full max-h-80 overflow-y-auto rounded-xl border border-base-content/10 bg-base-100 shadow-xl">
          {isFetching && foods.length === 0 && <p className="p-4 text-sm text-base-content/60">{t("tools.food-calculator.searching")}</p>}
          {!isFetching && foods.length === 0 && <p className="p-4 text-sm text-base-content/60">{t("tools.food-calculator.no_results")}</p>}
          <ul>
            {foods.map((food) => (
              <li key={food.id}>
                <button
                  className="w-full text-left px-4 py-3 hover:bg-base-200 focus:bg-base-200 focus:outline-none border-b border-base-content/5 last:border-0"
                  onClick={() => select(food)}
                  type="button"
                >
                  <span className="block text-sm font-medium text-base-content">{food.name}</span>
                  <span className="block text-xs text-base-content/60">
                    {food.id.startsWith("user-") && `${t("tools.food-calculator.scan.my_products")} · `}
                    {t("tools.food-calculator.per_100g_short", { kcal: formatNumber(food.kcal) })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
