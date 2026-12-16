import Link from "next/link";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  blue: "bg-blue-500",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  purple: "bg-purple-500",
  slate: "bg-slate-500",
  rose: "bg-rose-500",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "blue",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  href?: string;
}) {
  const body = (
    <div className="h-full rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900">
      <div className="flex items-center gap-2">
        <span className={cn("rounded-lg p-1.5 text-white", TONES[tone])}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</span>
      </div>
      <div className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
      {hint && <div className="mt-1 text-xs text-gray-600 dark:text-gray-300">{hint}</div>}
    </div>
  );
  return href ? (
    <Link className="block h-full" href={href}>
      {body}
    </Link>
  ) : (
    body
  );
}

export function Panel({ title, actions, children, className }: { title?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-4 py-3 dark:border-gray-700">
          {title && <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">{children}</p>;
}

/** Previous/next links that keep the other query parameters. */
export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const hrefFor = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-300">
      <span>
        {from}–{to} din {total}
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className="btn btn-sm" href={hrefFor(page - 1)}>
            Înapoi
          </Link>
        ) : (
          <span className="btn btn-sm btn-disabled">Înapoi</span>
        )}
        <span className="self-center">
          Pagina {page} din {pages}
        </span>
        {page < pages ? (
          <Link className="btn btn-sm" href={hrefFor(page + 1)}>
            Înainte
          </Link>
        ) : (
          <span className="btn btn-sm btn-disabled">Înainte</span>
        )}
      </div>
    </div>
  );
}

/** Vertical bars, one per day, with the value in a tooltip. */
export function DailyBars({ data, color = "bg-blue-500" }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((point) => point.value));
  return (
    <div>
      <div className="flex h-32 items-end gap-[3px]">
        {data.map((point) => (
          <div className="group relative flex h-full flex-1 items-end" key={point.label}>
            <div className={cn("w-full rounded-t", color, point.value === 0 && "opacity-20")} style={{ height: `${Math.max(4, (point.value / max) * 100)}%` }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white group-hover:block">
              {point.label}: {point.value}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-gray-500 dark:text-gray-400">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

/** Reads a positive page number from a query parameter. */
export function pageFrom(value: string | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}
