"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useI18n } from "locales/client";

import type { RecipeView } from "@/entities/food/types/food.types";

import { paths } from "@/shared/constants/paths";
import { formatNumber } from "@/features/tools/food-calculator/lib/food-calculator";
import { divideNutrition, sumNutrition } from "@/entities/food/lib/nutrition";

interface RecipeLibraryProps {
  readyRecipes: RecipeView[];
  myRecipes: RecipeView[];
  isSignedIn: boolean;
  onLoad: (recipe: RecipeView, own: boolean) => void;
  onDelete: (recipe: RecipeView) => void;
}

function kcalPerServing(recipe: RecipeView): number {
  return divideNutrition(sumNutrition(recipe.ingredients), recipe.servings).kcal;
}

function RecipeCard({ recipe, onLoad, onDelete }: { recipe: RecipeView; onLoad: () => void; onDelete?: () => void }) {
  const t = useI18n();
  return (
    <li className="rounded-xl border border-base-content/10 bg-base-100/60 dark:bg-base-100/20 p-4 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-base-content">{recipe.name}</h3>
        {onDelete && (
          <button
            aria-label={t("tools.food-calculator.delete")}
            className="btn btn-ghost btn-xs btn-square text-error"
            onClick={onDelete}
            title={t("tools.food-calculator.delete")}
            type="button"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      {recipe.description && <p className="text-sm text-base-content/70">{recipe.description}</p>}
      <p className="text-xs text-base-content/60">
        {t("tools.food-calculator.kcal_per_serving", { kcal: formatNumber(kcalPerServing(recipe)) })} ·{" "}
        {t("tools.food-calculator.servings_count", { count: recipe.servings })}
      </p>
      <button className="btn btn-primary btn-sm mt-auto self-start rounded-lg" onClick={onLoad} type="button">
        {t("tools.food-calculator.load")}
      </button>
    </li>
  );
}

export function RecipeLibrary({ readyRecipes, myRecipes, isSignedIn, onLoad, onDelete }: RecipeLibraryProps) {
  const t = useI18n();
  const [tab, setTab] = useState<"ready" | "mine">("ready");
  const [category, setCategory] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(readyRecipes.map((recipe) => recipe.category).filter((value): value is string => Boolean(value)))),
    [readyRecipes],
  );
  const shownReady = category ? readyRecipes.filter((recipe) => recipe.category === category) : readyRecipes;

  return (
    <section className="rounded-3xl border border-base-content/5 bg-base-100/50 dark:bg-base-200/20 p-5 sm:p-6 shadow-xl">
      <div className="tabs tabs-boxed mb-4 inline-flex">
        <button className={`tab ${tab === "ready" ? "tab-active" : ""}`} onClick={() => setTab("ready")} type="button">
          {t("tools.food-calculator.ready_recipes")}
        </button>
        <button className={`tab ${tab === "mine" ? "tab-active" : ""}`} onClick={() => setTab("mine")} type="button">
          {t("tools.food-calculator.my_recipes")}
        </button>
      </div>

      {tab === "ready" && (
        <>
          {categories.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4">
              <button className={`btn btn-xs rounded-full ${category === null ? "btn-primary" : "btn-ghost"}`} onClick={() => setCategory(null)} type="button">
                {t("tools.food-calculator.all_categories")}
              </button>
              {categories.map((name) => (
                <button
                  className={`btn btn-xs rounded-full ${category === name ? "btn-primary" : "btn-ghost"}`}
                  key={name}
                  onClick={() => setCategory(name)}
                  type="button"
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {shownReady.map((recipe) => (
              <RecipeCard key={recipe.id} onLoad={() => onLoad(recipe, false)} recipe={recipe} />
            ))}
          </ul>
        </>
      )}

      {tab === "mine" && !isSignedIn && (
        <div className="text-sm text-base-content/70">
          <p className="mb-3">{t("tools.food-calculator.login_to_save")}</p>
          <Link className="btn btn-primary btn-sm rounded-lg" href={`/${paths.signIn}`}>
            {t("tools.food-calculator.login")}
          </Link>
        </div>
      )}

      {tab === "mine" && isSignedIn && myRecipes.length === 0 && (
        <p className="text-sm text-base-content/70">{t("tools.food-calculator.no_saved_recipes")}</p>
      )}

      {tab === "mine" && isSignedIn && myRecipes.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {myRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} onDelete={() => onDelete(recipe)} onLoad={() => onLoad(recipe, true)} recipe={recipe} />
          ))}
        </ul>
      )}
    </section>
  );
}
