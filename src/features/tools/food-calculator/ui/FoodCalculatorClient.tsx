"use client";

import { useEffect, useMemo, useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { Save, FilePlus2, ScanBarcode, X } from "lucide-react";
import { useI18n } from "locales/client";

import type { Food, RecipeView } from "@/entities/food/types/food.types";

import { ScanProductDialog } from "@/features/tools/food-calculator/ui/components/scan/ScanProductDialog";
import { RecipeLibrary } from "@/features/tools/food-calculator/ui/components/RecipeLibrary";
import { NutritionSummary } from "@/features/tools/food-calculator/ui/components/NutritionSummary";
import { IngredientRow } from "@/features/tools/food-calculator/ui/components/IngredientRow";
import { FoodSearch } from "@/features/tools/food-calculator/ui/components/FoodSearch";
import { itemGrams, itemsFromRecipe, newItem, type CalculatorItem } from "@/features/tools/food-calculator/lib/food-calculator";
import { saveRecipeAction } from "@/features/tools/food-calculator/actions/save-recipe.action";
import { getUserFoodsAction } from "@/features/tools/food-calculator/actions/get-user-foods.action";
import { getRecipesAction } from "@/features/tools/food-calculator/actions/get-recipes.action";
import { deleteUserFoodAction } from "@/features/tools/food-calculator/actions/delete-user-food.action";
import { deleteRecipeAction } from "@/features/tools/food-calculator/actions/delete-recipe.action";
import { useCurrentUser } from "@/entities/user/model/useCurrentUser";
import { sumNutrition } from "@/entities/food/lib/nutrition";
import { brandedToast } from "@/components/ui/toast";

export function FoodCalculatorClient({ readyRecipes }: { readyRecipes: RecipeView[] }) {
  const t = useI18n();
  const user = useCurrentUser();

  const [items, setItems] = useState<CalculatorItem[]>([]);
  const [name, setName] = useState("");
  const [servings, setServings] = useState(1);
  const [dailyTarget, setDailyTarget] = useState<number | null>(null);
  /** The user's own recipe being edited, saved over on "save" */
  const [editingId, setEditingId] = useState<string | null>(null);
  /** The ready-made recipe shown below the calculator, with its method */
  const [shownRecipe, setShownRecipe] = useState<RecipeView | null>(null);
  const [myRecipes, setMyRecipes] = useState<RecipeView[]>([]);
  /** Packaged products the user saved from a barcode or a label photo */
  const [myProducts, setMyProducts] = useState<Food[]>([]);
  const [scanOpen, setScanOpen] = useState(false);

  const { execute: loadMyRecipes } = useAction(getRecipesAction, { onSuccess: ({ data }) => setMyRecipes(data ?? []) });
  const { execute: loadMyProducts } = useAction(getUserFoodsAction, { onSuccess: ({ data }) => setMyProducts(data ?? []) });
  const userId = user?.id;
  useEffect(() => {
    if (userId) {
      loadMyRecipes();
      loadMyProducts();
    }
  }, [userId, loadMyRecipes, loadMyProducts]);

  const deleteProduct = useAction(deleteUserFoodAction, {
    onSuccess: ({ data }) => {
      if (!data) return;
      setMyProducts((products) => products.filter((product) => product.id !== data.id));
      brandedToast({ title: t("tools.food-calculator.scan.product_deleted"), variant: "success" });
    },
    onError: ({ error }) => brandedToast({ title: error.serverError ?? t("tools.food-calculator.save_error"), variant: "error" }),
  });

  const saveRecipe = useAction(saveRecipeAction, {
    onSuccess: ({ data }) => {
      if (!data) return;
      setEditingId(data.id);
      setMyRecipes((recipes) => [data, ...recipes.filter((recipe) => recipe.id !== data.id)]);
      brandedToast({ title: t("tools.food-calculator.saved"), variant: "success" });
    },
    onError: ({ error }) => brandedToast({ title: error.serverError ?? t("tools.food-calculator.save_error"), variant: "error" }),
  });

  const deleteRecipe = useAction(deleteRecipeAction, {
    onSuccess: ({ data }) => {
      if (!data) return;
      setMyRecipes((recipes) => recipes.filter((recipe) => recipe.id !== data.id));
      if (editingId === data.id) setEditingId(null);
      brandedToast({ title: t("tools.food-calculator.deleted"), variant: "success" });
    },
  });

  const totals = useMemo(() => sumNutrition(items.map((item) => ({ food: item.food, grams: itemGrams(item) }))), [items]);

  const addFood = (food: Food) => setItems((current) => [...current, newItem(food)]);
  const updateItem = (updated: CalculatorItem) => setItems((current) => current.map((item) => (item.key === updated.key ? updated : item)));
  const removeItem = (key: string) => setItems((current) => current.filter((item) => item.key !== key));

  const reset = () => {
    setItems([]);
    setName("");
    setServings(1);
    setEditingId(null);
    setShownRecipe(null);
  };

  const loadRecipe = (recipe: RecipeView, own: boolean) => {
    setItems(itemsFromRecipe(recipe));
    setName(recipe.name);
    setServings(recipe.servings);
    setEditingId(own ? recipe.id : null);
    setShownRecipe(own ? null : recipe);
    brandedToast({ title: t("tools.food-calculator.loaded", { name: recipe.name }), variant: "success" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addScannedProduct = (food: Food, saved: boolean) => {
    if (saved) setMyProducts((products) => [food, ...products.filter((product) => product.id !== food.id)]);
    addFood(food);
  };

  const removeProduct = (food: Food) => {
    if (window.confirm(t("tools.food-calculator.scan.delete_product_confirm", { name: food.name }))) {
      deleteProduct.execute({ id: food.id });
    }
  };

  const removeRecipe = (recipe: RecipeView) => {
    if (window.confirm(t("tools.food-calculator.delete_confirm", { name: recipe.name }))) {
      deleteRecipe.execute({ id: recipe.id });
    }
  };

  const save = () => {
    if (!name.trim()) {
      brandedToast({ title: t("tools.food-calculator.name_required"), variant: "error" });
      return;
    }
    saveRecipe.execute({
      id: editingId ?? undefined,
      name: name.trim(),
      servings,
      ingredients: items
        .map((item) => ({ foodId: item.food.id, grams: Math.round(itemGrams(item) * 10) / 10 }))
        .filter((ingredient) => ingredient.grams > 0),
    });
  };

  const isSaving = saveRecipe.status === "executing";

  return (
    <div className="max-w-5xl mx-auto grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,22rem)] items-start">
        <div className="rounded-3xl border border-base-content/5 bg-base-100/50 dark:bg-base-200/20 p-5 sm:p-6 shadow-xl space-y-5">
          <FoodSearch onSelect={addFood} ownFoods={myProducts} />

          <div className="space-y-2">
            <button className="btn btn-outline btn-sm rounded-xl" onClick={() => setScanOpen(true)} type="button">
              <ScanBarcode className="w-4 h-4" />
              {t("tools.food-calculator.scan.scan_button")}
            </button>
            {myProducts.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-base-content/70 mb-1">{t("tools.food-calculator.scan.my_products")}</p>
                <ul className="flex flex-wrap gap-2">
                  {myProducts.map((product) => (
                    <li className="flex items-center rounded-full border border-base-content/10 bg-base-100 text-xs" key={product.id}>
                      <button className="pl-3 pr-1 py-1 hover:underline" onClick={() => addFood(product)} type="button">
                        {product.name}
                      </button>
                      <button
                        aria-label={t("tools.food-calculator.scan.delete_product", { name: product.name })}
                        className="p-1 pr-2 text-base-content/50 hover:text-error"
                        onClick={() => removeProduct(product)}
                        title={t("tools.food-calculator.delete")}
                        type="button"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-bold text-base-content mb-1">{t("tools.food-calculator.ingredients_title")}</h2>
            {items.length === 0 ? (
              <p className="text-sm text-base-content/60 py-4">{t("tools.food-calculator.empty")}</p>
            ) : (
              <ul>
                {items.map((item) => (
                  <IngredientRow item={item} key={item.key} onChange={updateItem} onRemove={() => removeItem(item.key)} />
                ))}
              </ul>
            )}
          </div>

          <div className="grid sm:grid-cols-[1fr_auto] gap-4">
            <div>
              <label className="block text-sm font-semibold text-base-content mb-2" htmlFor="recipe-name">
                {t("tools.food-calculator.recipe_name")}
              </label>
              <input
                className="input input-bordered w-full rounded-xl"
                id="recipe-name"
                maxLength={100}
                onChange={(event) => setName(event.target.value)}
                placeholder={t("tools.food-calculator.recipe_name_placeholder")}
                value={name}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-base-content mb-2" htmlFor="recipe-servings">
                {t("tools.food-calculator.servings")}
              </label>
              <input
                className="input input-bordered w-28 rounded-xl"
                id="recipe-servings"
                inputMode="numeric"
                max={50}
                min={1}
                onChange={(event) => setServings(Math.min(50, Math.max(1, Math.round(Number(event.target.value)) || 1)))}
                type="number"
                value={servings}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {user && (
              <button className="btn btn-primary rounded-xl" disabled={isSaving || items.length === 0} onClick={save} type="button">
                <Save className="w-4 h-4" />
                {isSaving ? t("tools.food-calculator.saving") : editingId ? t("tools.food-calculator.update") : t("tools.food-calculator.save")}
              </button>
            )}
            <button className="btn btn-ghost rounded-xl" disabled={items.length === 0 && !name} onClick={reset} type="button">
              <FilePlus2 className="w-4 h-4" />
              {editingId ? t("tools.food-calculator.new_recipe") : t("tools.food-calculator.clear")}
            </button>
          </div>
          {!user && items.length > 0 && <p className="text-xs text-base-content/60">{t("tools.food-calculator.login_to_save")}</p>}
        </div>

        <NutritionSummary
          calorieCalculatorHref={"/calculatoare/calorii"}
          dailyTarget={dailyTarget}
          onDailyTargetChange={setDailyTarget}
          servings={servings}
          totals={totals}
        />
      </div>

      {shownRecipe?.steps && shownRecipe.steps.length > 0 && (
        <section className="rounded-3xl border border-base-content/5 bg-base-100/50 dark:bg-base-200/20 p-5 sm:p-6 shadow-xl">
          <h2 className="text-lg font-bold text-base-content mb-3">
            {t("tools.food-calculator.steps_title")}: {shownRecipe.name}
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-base-content/80">
            {shownRecipe.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      <ScanProductDialog isSignedIn={Boolean(user)} onConfirmed={addScannedProduct} onOpenChange={setScanOpen} open={scanOpen} />

      <RecipeLibrary
        isSignedIn={Boolean(user)}
        myRecipes={myRecipes}
        onDelete={removeRecipe}
        onLoad={loadRecipe}
        readyRecipes={readyRecipes}
      />

      <div className="text-xs text-base-content/60 space-y-1">
        <p>{t("tools.food-calculator.disclaimer")}</p>
        <p>{t("tools.food-calculator.source")}</p>
      </div>
    </div>
  );
}
