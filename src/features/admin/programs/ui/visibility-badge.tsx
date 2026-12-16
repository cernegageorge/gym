"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ProgramVisibility } from "@prisma/client";

import { updateProgramVisibility } from "../actions/update-program-visibility.action";

import { cn } from "@/shared/lib/utils";

interface VisibilityBadgeProps {
  programId: string;
  currentVisibility: ProgramVisibility;
}

const LABELS: Record<ProgramVisibility, string> = {
  [ProgramVisibility.DRAFT]: "Ciornă (nu apare pe site)",
  [ProgramVisibility.PUBLISHED]: "Publicat",
  [ProgramVisibility.ARCHIVED]: "Arhivat",
};

const COLORS: Record<ProgramVisibility, string> = {
  [ProgramVisibility.DRAFT]: "select-warning",
  [ProgramVisibility.PUBLISHED]: "select-success",
  [ProgramVisibility.ARCHIVED]: "",
};

/** A plain select: a dropdown menu was cut off by the table on the last rows. */
export function VisibilityBadge({ programId, currentVisibility }: VisibilityBadgeProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const change = (visibility: ProgramVisibility) => {
    if (visibility === currentVisibility) return;
    setError(null);
    startTransition(async () => {
      const result = await updateProgramVisibility(programId, visibility);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  };

  return (
    <div className="space-y-1">
      <select
        aria-label="Starea programului"
        className={cn("select select-bordered select-sm", COLORS[currentVisibility])}
        disabled={pending}
        onChange={(event) => change(event.target.value as ProgramVisibility)}
        value={currentVisibility}
      >
        {Object.values(ProgramVisibility).map((visibility) => (
          <option key={visibility} value={visibility}>
            {LABELS[visibility]}
          </option>
        ))}
      </select>
      {pending && <p className="text-xs text-gray-500">Se salvează…</p>}
      {error && <p className="max-w-[220px] text-xs text-red-600">{error}</p>}
    </div>
  );
}
