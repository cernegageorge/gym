"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

/** Filter groups shown above the programs, with the `?nivel=` value that selects each one. */
const LEVEL_FILTERS = [
  { value: "toate", label: "Toate", levels: null },
  { value: "incepatori", label: "Începători", levels: ["BEGINNER"] },
  { value: "intermediari", label: "Intermediari", levels: ["INTERMEDIATE"] },
  { value: "avansati", label: "Avansați", levels: ["ADVANCED", "EXPERT"] },
] as const satisfies ReadonlyArray<{ value: string; label: string; levels: readonly string[] | null }>;

type FilterValue = (typeof LEVEL_FILTERS)[number]["value"];

export interface ProgramLevelFilterItem {
  id: string;
  /** A ProgramLevel value. */
  level: string;
  card: ReactNode;
}

function matches(filter: FilterValue, level: string) {
  const levels = LEVEL_FILTERS.find((f) => f.value === filter)?.levels;
  return !levels || (levels as readonly string[]).includes(level);
}

/** Program cards with level buttons above them. The choice is kept in `?nivel=` so a filtered list can be shared. */
export function ProgramLevelFilter({ items, label }: { items: ProgramLevelFilterItem[]; label: string }) {
  const [filter, setFilter] = useState<FilterValue>("toate");

  // Only the groups that have programs, plus "Toate".
  const filters = LEVEL_FILTERS.filter((f) => !f.levels || items.some((item) => matches(f.value, item.level)));

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("nivel");
    if (filters.some((f) => f.value === fromUrl)) setFilter(fromUrl as FilterValue);
    // Read once, on the first render in the browser.
  }, []);

  const select = (value: FilterValue) => {
    setFilter(value);
    const url = new URL(window.location.href);
    if (value === "toate") url.searchParams.delete("nivel");
    else url.searchParams.set("nivel", value);
    window.history.replaceState(window.history.state, "", url);
  };

  const visible = items.filter((item) => matches(filter, item.level));

  return (
    <div className="space-y-4 sm:space-y-6">
      {filters.length > 2 && (
        <div aria-label="Nivel" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group">
          {filters.map((f) => {
            const count = items.filter((item) => matches(f.value, item.level)).length;
            const active = f.value === filter;
            return (
              <button
                aria-pressed={active}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "border-[#4F8EF7] bg-[#4F8EF7] text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-[#4F8EF7]/50 hover:text-[#4F8EF7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
                )}
                key={f.value}
                onClick={() => select(f.value)}
                type="button"
              >
                {f.label}
                <span className={cn("ml-1.5 text-xs", active ? "text-white/80" : "text-slate-400")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      <div aria-label={label} className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6" role="list">
        {visible.map((item, index) => (
          <article
            className="relative animate-fade-in-up"
            key={item.id}
            role="listitem"
            style={{ animationDelay: `${index * 100}ms`, animationFillMode: "both" }}
          >
            {item.card}
          </article>
        ))}
      </div>
    </div>
  );
}
