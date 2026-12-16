"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { addMeasurementAction, deleteMeasurementAction } from "../actions/body-measurement.actions";

import { MEASUREMENT_FIELDS, type MeasurementField, type MeasurementRow } from "@/server/body-measurements/body-measurement.fields";

const FIELDS = Object.entries(MEASUREMENT_FIELDS) as [MeasurementField, (typeof MEASUREMENT_FIELDS)[MeasurementField]][];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(new Date());
const showDate = (day: string) => {
  const [year, month, date] = day.split("-");
  return `${Number(date)}.${month}.${year}`;
};
const fmt = (value: number) => new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 1 }).format(value);

export function BodyProgress({ rows, readOnly = false }: { rows: MeasurementRow[]; readOnly?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [values, setValues] = useState<Partial<Record<MeasurementField, string>>>({});
  const [chartField, setChartField] = useState<MeasurementField>("weightKg");

  const usedFields = FIELDS.filter(([field]) => rows.some((row) => row.values[field] != null));
  const chartData = useMemo(
    () => rows.filter((row) => row.values[chartField] != null).map((row) => ({ day: showDate(row.measuredAt), value: row.values[chartField] })),
    [rows, chartField],
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed: Partial<Record<MeasurementField, number>> = {};
    for (const [field] of FIELDS) {
      const text = values[field]?.trim().replace(",", ".");
      if (text) parsed[field] = Number(text);
    }
    startTransition(async () => {
      const result = await addMeasurementAction({ measuredAt: date, note, ...parsed });
      if (result.error) return setError(result.error);
      setValues({});
      setNote("");
      router.refresh();
    });
  };

  const remove = (id: string) => {
    if (!window.confirm("Ștergi această înregistrare?")) return;
    startTransition(async () => {
      const result = await deleteMeasurementAction(id);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {!readOnly && (
        <form className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-700" onSubmit={submit}>
          <h2 className="text-lg font-semibold">Adaugă o măsurătoare</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Completează doar ce ai măsurat. Pentru rezultate comparabile, măsoară-te dimineața, înainte de masă, cu metrul de croitorie
            lipit de piele, dar fără să strângi.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <label className="flex flex-col gap-1 text-sm">
              Data
              <input className="input input-bordered input-sm" max={today()} onChange={(e) => setDate(e.target.value)} required type="date" value={date} />
            </label>
            {FIELDS.map(([field, rule]) => (
              <label className="flex flex-col gap-1 text-sm" key={field}>
                {rule.label} ({rule.unit})
                <input
                  className="input input-bordered input-sm"
                  inputMode="decimal"
                  onChange={(e) => setValues((current) => ({ ...current, [field]: e.target.value }))}
                  placeholder="–"
                  value={values[field] ?? ""}
                />
              </label>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Notiță (opțional)
            <textarea
              className="textarea textarea-bordered"
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Cum te-ai simțit, ce ai mâncat, ce ai schimbat…"
              rows={2}
              value={note}
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn btn-primary btn-sm" disabled={pending} type="submit">
            {pending ? "Se salvează…" : "Salvează"}
          </button>
        </form>
      )}

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">Nicio măsurătoare încă.</p>
      ) : (
        <>
          {usedFields.length > 0 && (
            <section className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Evoluție</h2>
                <select
                  className="select select-bordered select-sm"
                  onChange={(e) => setChartField(e.target.value as MeasurementField)}
                  value={usedFields.some(([f]) => f === chartField) ? chartField : usedFields[0][0]}
                >
                  {usedFields.map(([field, rule]) => (
                    <option key={field} value={field}>
                      {rule.label}
                    </option>
                  ))}
                </select>
              </div>
              <Summary field={usedFields.some(([f]) => f === chartField) ? chartField : usedFields[0][0]} rows={rows} />
              {chartData.length > 1 && (
                <div className="h-56">
                  <ResponsiveContainer height="100%" width="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" fontSize={11} />
                      <YAxis domain={["auto", "auto"]} fontSize={11} width={40} />
                      <Tooltip formatter={(value) => `${value} ${MEASUREMENT_FIELDS[chartField].unit}`} />
                      <Line dataKey="value" stroke="#2563eb" strokeWidth={2} type="monotone" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          )}

          <section className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Data</th>
                  {usedFields.map(([field, rule]) => (
                    <th className="text-right" key={field}>
                      {rule.label} ({rule.unit})
                    </th>
                  ))}
                  <th>Notiță</th>
                  {!readOnly && <th />}
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap">{showDate(row.measuredAt)}</td>
                    {usedFields.map(([field]) => (
                      <td className="text-right" key={field}>
                        {row.values[field] != null ? fmt(row.values[field]!) : "–"}
                      </td>
                    ))}
                    <td className="max-w-xs text-xs">{row.note}</td>
                    {!readOnly && (
                      <td>
                        <button className="btn btn-ghost btn-xs" disabled={pending} onClick={() => remove(row.id)} title="Șterge" type="button">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}

/** First and latest value of a field, with the change. */
function Summary({ field, rows }: { field: MeasurementField; rows: MeasurementRow[] }) {
  const points = rows.filter((row) => row.values[field] != null);
  if (points.length === 0) return null;
  const first = points[0].values[field]!;
  const last = points[points.length - 1].values[field]!;
  const diff = Math.round((last - first) * 10) / 10;
  const unit = MEASUREMENT_FIELDS[field].unit;
  return (
    <p className="mb-3 text-sm">
      Acum: <strong>{fmt(last)} {unit}</strong>
      {points.length > 1 && (
        <>
          {" "}
          · la început ({showDate(points[0].measuredAt)}): {fmt(first)} {unit} · diferență:{" "}
          <strong>
            {diff > 0 ? "+" : ""}
            {fmt(diff)} {unit}
          </strong>
        </>
      )}
    </p>
  );
}
