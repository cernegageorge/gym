import Link from "next/link";
import { Dumbbell, Image as ImageIcon, ImageOff, Video } from "lucide-react";
import { getI18n } from "locales/server";
import { ExerciseAttributeNameEnum, ExerciseAttributeValueEnum } from "@prisma/client";

import type { TFunction } from "locales/client";

import { toPublicPath } from "@/shared/lib/public-routes";
import { getAttributeValueLabel } from "@/shared/lib/attribute-value-translation";
import { getExerciseTotals, listExercises, type ExerciseMediaFilter } from "@/server/admin/admin-exercises.repository";
import { EQUIPMENT_CONFIG } from "@/features/workout-builder/model/equipment-config";
import { EmptyState, PageHeader, Pagination, StatCard, pageFrom } from "@/features/admin/shared/ui/admin-ui";
import { formatNumber } from "@/features/admin/shared/lib/format";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;
const V = ExerciseAttributeValueEnum;
const MUSCLES = [
  V.ABDOMINALS,
  V.OBLIQUES,
  V.BACK,
  V.LATS,
  V.TRAPS,
  V.CHEST,
  V.SHOULDERS,
  V.BICEPS,
  V.TRICEPS,
  V.FOREARMS,
  V.GLUTES,
  V.QUADRICEPS,
  V.HAMSTRINGS,
  V.CALVES,
  V.ADDUCTORS,
  V.ABDUCTORS,
  V.HIP_FLEXOR,
  V.BREATHING,
  V.PELVIC_FLOOR,
];
const EQUIPMENT = [...EQUIPMENT_CONFIG.map((item) => item.value), V.MACHINE, V.EZ_BAR, V.MEDICINE_BALL, V.SWISS_BALL, V.TRX, V.OTHER];
const SOURCES: Record<string, string> = { fedb: "free-exercise-db", wger: "wger", cernega: "Cernega" };
const MEDIA: Record<ExerciseMediaFilter, string> = { any: "Oricare", video: "Cu clip", image: "Doar imagine", none: "Fără imagine sau clip" };

interface AdminExercisesPageProps {
  searchParams: Promise<{ q?: string; muscle?: string; equipment?: string; source?: string; media?: string; page?: string }>;
}

const asValue = (value: string | undefined, allowed: ExerciseAttributeValueEnum[]) =>
  allowed.includes(value as ExerciseAttributeValueEnum) ? (value as ExerciseAttributeValueEnum) : undefined;

export default async function AdminExercisesPage({ searchParams }: AdminExercisesPageProps) {
  const params = await searchParams;
  const muscle = asValue(params.muscle, MUSCLES);
  const equipment = asValue(params.equipment, EQUIPMENT);
  const source = params.source && params.source in SOURCES ? params.source : undefined;
  const media = (params.media && params.media in MEDIA ? params.media : "any") as ExerciseMediaFilter;
  const page = pageFrom(params.page);

  const [t, totals, { total, exercises }] = await Promise.all([
    getI18n(),
    getExerciseTotals(),
    listExercises({ search: params.q, muscle, equipment, source, media, page, pageSize: PAGE_SIZE }),
  ]);
  const label = (value: ExerciseAttributeValueEnum) => getAttributeValueLabel(value, t as unknown as TFunction);
  const filters = { q: params.q, muscle, equipment, source, media: media === "any" ? undefined : media };

  return (
    <div className="space-y-6">
      <PageHeader description="Toate exercițiile din bază, cu mușchii, echipamentul, sursa și cât sunt folosite." title="Exerciții" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          hint={totals.bySource.map((row) => `${SOURCES[row.source] ?? row.source}: ${row.count}`).join(" · ")}
          icon={Dumbbell}
          label="Total"
          value={formatNumber(totals.bySource.reduce((sum, row) => sum + row.count, 0))}
        />
        <StatCard href="/admin/exercises?media=video" icon={Video} label="Cu clip" tone="green" value={formatNumber(totals.withVideo)} />
        <StatCard href="/admin/exercises?media=image" icon={ImageIcon} label="Doar imagine" tone="amber" value={formatNumber(totals.withImageOnly)} />
        <StatCard href="/admin/exercises?media=none" icon={ImageOff} label="Fără imagine sau clip" tone="rose" value={formatNumber(totals.withoutMedia)} />
      </div>

      <form className="flex flex-wrap items-end gap-2" method="get">
        <label className="form-control min-w-[200px] flex-1">
          <span className="label-text mb-1 text-xs">Caută</span>
          <input className="input input-sm input-bordered" defaultValue={params.q} name="q" placeholder="nume sau slug" />
        </label>
        <label className="form-control">
          <span className="label-text mb-1 text-xs">Mușchi</span>
          <select className="select select-sm select-bordered" defaultValue={muscle ?? ""} name="muscle">
            <option value="">Toți</option>
            {MUSCLES.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-control">
          <span className="label-text mb-1 text-xs">Echipament</span>
          <select className="select select-sm select-bordered" defaultValue={equipment ?? ""} name="equipment">
            <option value="">Oricare</option>
            {EQUIPMENT.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-control">
          <span className="label-text mb-1 text-xs">Sursă</span>
          <select className="select select-sm select-bordered" defaultValue={source ?? ""} name="source">
            <option value="">Toate</option>
            {Object.entries(SOURCES).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="form-control">
          <span className="label-text mb-1 text-xs">Imagine / clip</span>
          <select className="select select-sm select-bordered" defaultValue={media} name="media">
            {Object.entries(MEDIA).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-sm btn-primary" type="submit">
          Filtrează
        </button>
        {Object.values(filters).some(Boolean) && (
          <Link className="btn btn-sm btn-ghost" href="/admin/exercises">
            Șterge filtrele
          </Link>
        )}
      </form>

      {exercises.length === 0 ? (
        <EmptyState>Niciun exercițiu nu se potrivește.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="table table-sm">
            <thead>
              <tr>
                <th className="w-14" />
                <th>Exercițiu</th>
                <th>Mușchi</th>
                <th>Echipament</th>
                <th>Sursă</th>
                <th className="text-right" title="De câte ori apare în antrenamentele utilizatorilor">
                  În antrenamente
                </th>
                <th className="text-right">În programe</th>
              </tr>
            </thead>
            <tbody>
              {exercises.map((exercise) => {
                const values = (name: ExerciseAttributeNameEnum) =>
                  exercise.attributes.filter((a) => a.attributeName.name === name).map((a) => a.attributeValue.value);
                const primary = values(ExerciseAttributeNameEnum.PRIMARY_MUSCLE);
                const secondary = values(ExerciseAttributeNameEnum.SECONDARY_MUSCLE);
                return (
                  <tr key={exercise.id}>
                    <td>
                      {exercise.fullVideoImageUrl ? (
                        <img alt="" className="h-10 w-12 rounded object-cover" loading="lazy" src={exercise.fullVideoImageUrl} />
                      ) : (
                        <div className="flex h-10 w-12 items-center justify-center rounded bg-gray-100 dark:bg-gray-800">
                          <ImageOff className="h-4 w-4 text-gray-400" />
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="font-medium">
                        {exercise.nameRo ?? exercise.name}
                        {exercise.fullVideoUrl && <Video className="ml-1 inline h-3.5 w-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-xs text-gray-500">{exercise.slugEn}</div>
                    </td>
                    <td className="text-xs">
                      <div>{primary.map(label).join(", ") || "–"}</div>
                      {secondary.length > 0 && <div className="text-gray-500">+ {secondary.map(label).join(", ")}</div>}
                    </td>
                    <td className="text-xs">{values(ExerciseAttributeNameEnum.EQUIPMENT).map(label).join(", ") || "–"}</td>
                    <td className="text-xs">{SOURCES[exercise.source ?? "fedb"] ?? exercise.source}</td>
                    <td className="text-right">{exercise._count.WorkoutSessionExercise}</td>
                    <td className="text-right">{exercise._count.ProgramSessionExercise}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination basePath="/admin/exercises" page={page} pageSize={PAGE_SIZE} params={filters} total={total} />

      <p className="text-xs text-gray-500">
        Exercițiile se modifică prin fișierele din <code>brand/data</code> și scripturile de import, ca să rămână aceleași la orice
        reimport. Pe site, exercițiile se văd în{" "}
        <Link className="text-blue-600 hover:underline" href={toPublicPath("/statistics")}>
          statistici
        </Link>
        .
      </p>
    </div>
  );
}
