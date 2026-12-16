"use client";

import { Flower2, StretchHorizontal, Wind } from "lucide-react";
import { useI18n } from "locales/client";
import { ExerciseAttributeValueEnum } from "@prisma/client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { useWorkoutFeedback } from "@/shared/hooks/use-workout-feedback";
import { SPECIAL_CATEGORIES, type SpecialCategory } from "@/entities/exercise/shared/special-categories";

const CATEGORY_DISPLAY = {
  [ExerciseAttributeValueEnum.BREATHING]: {
    icon: Wind,
    label: "workout_builder.selection.special_breathing_label",
    description: "workout_builder.selection.special_breathing_description",
  },
  [ExerciseAttributeValueEnum.PELVIC_FLOOR]: {
    icon: Flower2,
    label: "workout_builder.selection.special_pelvic_floor_label",
    description: "workout_builder.selection.special_pelvic_floor_description",
  },
  [ExerciseAttributeValueEnum.STRETCHING]: {
    icon: StretchHorizontal,
    label: "workout_builder.selection.special_stretching_label",
    description: "workout_builder.selection.special_stretching_description",
  },
} as const satisfies Record<SpecialCategory, { icon: LucideIcon; label: string; description: string }>;

interface SpecialCategorySelectionProps {
  selectedMuscles: ExerciseAttributeValueEnum[];
  onToggleMuscle: (muscle: ExerciseAttributeValueEnum) => void;
}

/** Breathing, pelvic floor and stretching: picked like a muscle, shown as buttons under the muscle figure. */
export function SpecialCategorySelection({ selectedMuscles, onToggleMuscle }: SpecialCategorySelectionProps) {
  const t = useI18n();
  const { onTap } = useWorkoutFeedback();

  return (
    <section aria-labelledby="special-categories-title" className="space-y-2">
      <h3 className="text-center text-sm font-medium text-slate-600 dark:text-slate-300" id="special-categories-title">
        {t("workout_builder.selection.special_categories_title")}
      </h3>
      <div className="mx-auto grid max-w-xl grid-cols-3 gap-2">
        {SPECIAL_CATEGORIES.map((category) => {
          const { icon: Icon, label, description } = CATEGORY_DISPLAY[category];
          const isSelected = selectedMuscles.includes(category);

          return (
            <button
              aria-pressed={isSelected}
              className={cn(
                "flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2 text-center transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
                isSelected
                  ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
              )}
              key={category}
              onClick={() => {
                onTap();
                onToggleMuscle(category);
              }}
              type="button"
            >
              <Icon aria-hidden className="h-5 w-5 shrink-0" />
              <span className="text-xs font-semibold leading-tight sm:text-sm">{t(label)}</span>
              <span className="hidden text-xs leading-tight text-slate-500 dark:text-slate-400 sm:block">{t(description)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
