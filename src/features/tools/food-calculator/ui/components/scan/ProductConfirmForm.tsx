"use client";

import { useId, useMemo, useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { AlertTriangle, ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { useI18n } from "locales/client";

import type { Food } from "@/entities/food/types/food.types";

import { draftToFood, type ProductDraft } from "@/features/tools/food-calculator/lib/product-draft";
import { saveUserFoodAction } from "@/features/tools/food-calculator/actions/save-user-food.action";
import { checkNutrition, energyKcal, type LabelValues, type NutritionField } from "@/entities/food/lib/nutrition-checks";
import { brandedToast } from "@/components/ui/toast";

type FieldTexts = Record<NutritionField, string>;

const FIELD_ORDER: NutritionField[] = ["kj", "kcal", "fat", "satFat", "carbs", "sugars", "fibre", "protein", "salt"];
/** Rows shown indented under the row they are part of, as on a label */
const SUB_FIELDS = new Set<NutritionField>(["satFat", "sugars"]);

function toText(value: number | null): string {
  return value === null ? "" : String(value).replace(".", ",");
}

/** "12,5" or "12.5" as a number; empty as null; anything else as NaN so it is flagged. */
function toNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return null;
  return /^-?\d+(\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

interface ProductConfirmFormProps {
  draft: ProductDraft;
  isSignedIn: boolean;
  onBack: () => void;
  /** The checked product, saved to the account (`saved`) or only for this calculation */
  onConfirmed: (food: Food, saved: boolean) => void;
}

export function ProductConfirmForm({ draft, isSignedIn, onBack, onConfirmed }: ProductConfirmFormProps) {
  const t = useI18n();
  const formId = useId();
  const [name, setName] = useState(draft.name);
  const [brand, setBrand] = useState(draft.brand ?? "");
  const [serving, setServing] = useState(toText(draft.servingGrams));
  const [texts, setTexts] = useState<FieldTexts>(
    () => Object.fromEntries(FIELD_ORDER.map((field) => [field, toText(draft.values[field])])) as FieldTexts,
  );
  const [checked, setChecked] = useState(false);

  const fieldLabels: Record<NutritionField, string> = {
    kj: t("tools.food-calculator.scan.field_kj"),
    kcal: t("tools.food-calculator.scan.field_kcal"),
    fat: t("tools.food-calculator.fat"),
    satFat: t("tools.food-calculator.scan.field_sat_fat"),
    carbs: t("tools.food-calculator.carbs"),
    sugars: t("tools.food-calculator.scan.field_sugars"),
    fibre: t("tools.food-calculator.fibre"),
    protein: t("tools.food-calculator.protein"),
    salt: t("tools.food-calculator.salt"),
  };

  const values = useMemo(
    () => Object.fromEntries(FIELD_ORDER.map((field) => [field, toNumber(texts[field])])) as unknown as LabelValues,
    [texts],
  );
  const unreadable = FIELD_ORDER.filter((field) => Number.isNaN(values[field]));
  const servingGrams = toNumber(serving);
  const servingInvalid = servingGrams !== null && (Number.isNaN(servingGrams) || servingGrams <= 0 || servingGrams > 5000);

  const issues = useMemo(() => (unreadable.length > 0 ? [] : checkNutrition(values)), [values, unreadable.length]);
  const blocking = issues.filter((issue) => issue.code !== "energy_mismatch");
  const flagged = new Set<NutritionField>([...unreadable, ...issues.flatMap((issue) => issue.fields)]);
  const kcal = unreadable.length > 0 ? null : energyKcal(values);

  const valuesOk = unreadable.length === 0 && blocking.length === 0 && kcal !== null;
  const canSubmit = name.trim().length > 0 && valuesOk && !servingInvalid && checked;

  const save = useAction(saveUserFoodAction, {
    onSuccess: ({ data }) => {
      if (!data) return;
      brandedToast({ title: t("tools.food-calculator.scan.saved_product"), variant: "success" });
      onConfirmed(data, true);
    },
    onError: ({ error }) => brandedToast({ title: error.serverError ?? t("tools.food-calculator.scan.save_product_error"), variant: "error" }),
  });

  const submit = () => {
    if (!canSubmit || kcal === null) return;
    const checkedDraft: ProductDraft = {
      ...draft,
      name: name.trim(),
      brand: brand.trim() || null,
      servingGrams,
      values,
    };

    if (!isSignedIn) {
      onConfirmed(draftToFood(checkedDraft, kcal), false);
      return;
    }

    save.execute({
      barcode: draft.barcode,
      name: checkedDraft.name,
      brand: checkedDraft.brand,
      kcal,
      protein: values.protein ?? 0,
      carbs: values.carbs ?? 0,
      fat: values.fat ?? 0,
      sugars: values.sugars,
      fibre: values.fibre,
      satFat: values.satFat,
      salt: values.salt,
      servingGrams,
      source: draft.source,
    });
  };

  const isSaving = save.status === "executing";

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <button className="btn btn-ghost btn-sm rounded-lg -ml-2" onClick={onBack} type="button">
        <ArrowLeft className="w-4 h-4" />
        {t("tools.food-calculator.scan.back")}
      </button>

      <div className="rounded-xl bg-base-200/60 p-3 text-xs text-base-content/70 space-y-1">
        {draft.source === "openfoodfacts" ? (
          <p>
            {t("tools.food-calculator.scan.source_off")}{" "}
            {draft.sourceUrl && (
              <a className="link inline-flex items-center gap-1" href={draft.sourceUrl} rel="noopener noreferrer" target="_blank">
                {t("tools.food-calculator.scan.source_off_link")}
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </p>
        ) : (
          <p>{t("tools.food-calculator.scan.source_label")}</p>
        )}
        {draft.barcode && <p>{t("tools.food-calculator.scan.barcode_value", { barcode: draft.barcode })}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold mb-1" htmlFor={`${formId}-name`}>
            {t("tools.food-calculator.scan.name_label")}
          </label>
          <input
            className="input input-bordered w-full rounded-xl"
            id={`${formId}-name`}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("tools.food-calculator.scan.name_placeholder")}
            required
            value={name}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor={`${formId}-brand`}>
            {t("tools.food-calculator.scan.brand_label")}
          </label>
          <input
            className="input input-bordered w-full rounded-xl"
            id={`${formId}-brand`}
            maxLength={80}
            onChange={(event) => setBrand(event.target.value)}
            value={brand}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1" htmlFor={`${formId}-serving`}>
            {t("tools.food-calculator.scan.serving_label")}
          </label>
          <input
            aria-invalid={servingInvalid}
            className={`input input-bordered w-full rounded-xl ${servingInvalid ? "input-error" : ""}`}
            id={`${formId}-serving`}
            inputMode="decimal"
            onChange={(event) => setServing(event.target.value)}
            value={serving}
          />
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold mb-1">{t("tools.food-calculator.scan.values_title")}</legend>
        <p className="text-xs text-base-content/60 mb-2">{t("tools.food-calculator.scan.values_hint")}</p>
        <div className="divide-y divide-base-content/5 rounded-xl border border-base-content/10">
          {FIELD_ORDER.map((field) => {
            const inputId = `${formId}-${field}`;
            const isFlagged = flagged.has(field);
            return (
              <div className="flex items-center justify-between gap-3 px-3 py-2" key={field}>
                <label className={`text-sm ${SUB_FIELDS.has(field) ? "pl-4 text-base-content/70" : ""}`} htmlFor={inputId}>
                  {fieldLabels[field]}
                </label>
                <input
                  aria-invalid={isFlagged}
                  className={`input input-bordered input-sm w-28 rounded-lg text-right ${isFlagged ? "input-error" : ""}`}
                  id={inputId}
                  inputMode="decimal"
                  onChange={(event) => setTexts((current) => ({ ...current, [field]: event.target.value }))}
                  value={texts[field]}
                />
              </div>
            );
          })}
        </div>
      </fieldset>

      <div aria-live="polite" className="space-y-2">
        {unreadable.length > 0 && (
          <p className="flex gap-2 text-sm text-error">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            {t("tools.food-calculator.scan.issue_not_a_number")}
          </p>
        )}
        {issues.map((issue) => (
          <p className={`flex gap-2 text-sm ${issue.code === "energy_mismatch" ? "text-warning" : "text-error"}`} key={issue.code}>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            {t(`tools.food-calculator.scan.issue_${issue.code}`, { fields: issue.fields.map((field) => fieldLabels[field]).join(", ") })}
          </p>
        ))}
        {unreadable.length === 0 && issues.length === 0 && (
          <p className="flex gap-2 text-sm text-success">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            {t("tools.food-calculator.scan.checks_ok")}
          </p>
        )}
      </div>

      <label className="flex items-start gap-3 cursor-pointer">
        <input checked={checked} className="checkbox checkbox-primary mt-0.5" onChange={(event) => setChecked(event.target.checked)} type="checkbox" />
        <span className="text-sm">{t("tools.food-calculator.scan.confirm_checkbox")}</span>
      </label>

      <button className="btn btn-primary w-full rounded-xl" disabled={!canSubmit || isSaving} type="submit">
        {isSaving
          ? t("tools.food-calculator.saving")
          : isSignedIn
            ? t("tools.food-calculator.scan.add_and_save")
            : t("tools.food-calculator.scan.add")}
      </button>
      {!isSignedIn && <p className="text-xs text-base-content/60">{t("tools.food-calculator.scan.login_hint")}</p>}
    </form>
  );
}
