import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Clock, Dumbbell, ListChecks } from "lucide-react";
import { getI18n } from "locales/server";

import type { TFunction } from "locales/client";

import { getAttributeValueLabel } from "@/shared/lib/attribute-value-translation";
import { listPhotos } from "@/server/progress-photos/progress-photo.service";
import { isMediaConfigured } from "@/server/progress-photos/media-signing";
import { listMeasurements } from "@/server/body-measurements/body-measurement.service";
import { toMeasurementRows } from "@/server/body-measurements/body-measurement.fields";
import {
  findUserEnrollments,
  findUserFavoriteExercises,
  findUserProfile,
  findUserTopExercises,
  findUserWorkouts,
  findUserWorkoutTotals,
} from "@/server/admin/admin-users.repository";
import { ProgressPhotos } from "@/features/body-progress/ui/progress-photos";
import { BodyProgress } from "@/features/body-progress/ui/body-progress";
import { UserAdminActions } from "@/features/admin/users/ui/user-admin-actions";
import { EmptyState, PageHeader, Pagination, Panel, StatCard, pageFrom } from "@/features/admin/shared/ui/admin-ui";
import { formatDate, formatDateTime, formatDuration, formatNumber, formatRelative, formatSet } from "@/features/admin/shared/lib/format";
import { serverRequiredUser } from "@/entities/user/model/get-server-session-user";

export const dynamic = "force-dynamic";

const WORKOUTS_PER_PAGE = 10;
const PROVIDERS: Record<string, string> = { credential: "email și parolă", google: "Google" };
const PREFERENCE_LABELS: Record<string, string> = {
  goals: "Obiective",
  fitnessLevel: "Nivel",
  equipment: "Echipament",
  muscles: "Mușchi",
  duration: "Durata dorită (min)",
  weeklyFrequency: "Antrenamente pe săptămână",
  notificationDays: "Zile cu notificări",
  notificationTime: "Ora notificărilor",
};

interface AdminUserPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function AdminUserPage({ params, searchParams }: AdminUserPageProps) {
  const { id } = await params;
  const page = pageFrom((await searchParams).page);
  const [admin, user, totals, workouts, enrollments, favorites, measurements, photos, topExercises, t] = await Promise.all([
    serverRequiredUser(),
    findUserProfile(id),
    findUserWorkoutTotals(id),
    findUserWorkouts(id, page, WORKOUTS_PER_PAGE),
    findUserEnrollments(id),
    findUserFavoriteExercises(id),
    listMeasurements(id),
    listPhotos(id),
    findUserTopExercises(id),
    getI18n(),
  ]);
  if (!user) notFound();

  const label = (value: Parameters<typeof getAttributeValueLabel>[0]) => getAttributeValueLabel(value, t as unknown as TFunction);
  const providers = [...new Set(user.accounts.map((account) => PROVIDERS[account.providerId] ?? account.providerId))];
  const lastSeen = user.sessions[0]?.updatedAt ?? null;
  const preferences = user.onboardingPreferences as Record<string, unknown> | null;

  return (
    <div className="space-y-6">
      <Link className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline" href="/admin/users">
        <ArrowLeft className="h-4 w-4" /> Toți utilizatorii
      </Link>

      <PageHeader description={user.email} title={user.name || "(fără nume)"} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          hint={`${totals.finished} terminate · ultimul ${formatRelative(totals.lastAt)}`}
          icon={Dumbbell}
          label="Antrenamente"
          tone="purple"
          value={user._count.WorkoutSession}
        />
        <StatCard hint="suma duratelor înregistrate" icon={Clock} label="Timp total" tone="green" value={formatDuration(totals.totalSeconds)} />
        <StatCard
          hint={`${formatNumber(totals.totalSets)} serii în total`}
          icon={ListChecks}
          label="Serii bifate"
          tone="amber"
          value={formatNumber(totals.completedSets)}
        />
        <StatCard
          hint={`${enrollments.filter((e) => e.completedAt).length} terminate`}
          icon={CalendarCheck}
          label="Programe"
          tone="slate"
          value={enrollments.length}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Cont">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            <dt className="text-gray-500">Creat</dt>
            <dd>{formatDateTime(user.createdAt)}</dd>
            <dt className="text-gray-500">Văzut ultima dată</dt>
            <dd>{formatDateTime(lastSeen)}</dd>
            <dt className="text-gray-500">Conectare</dt>
            <dd>{providers.join(", ") || "–"}</dd>
            <dt className="text-gray-500">Email confirmat</dt>
            <dd>{user.emailVerified ? "da" : "nu"}</dd>
            <dt className="text-gray-500">Primul antrenament</dt>
            <dd>{formatDate(totals.firstAt)}</dd>
            <dt className="text-gray-500">Favorite</dt>
            <dd>{user._count.FavoriteExercises} exerciții</dd>
            <dt className="text-gray-500">Alimente și rețete</dt>
            <dd>
              {user._count.Foods} alimente salvate · {user._count.Recipes} rețete
            </dd>
            <dt className="text-gray-500">Mesaje trimise</dt>
            <dd>{user._count.feedbacks}</dd>
            {user.banned && (
              <>
                <dt className="text-gray-500">Blocat</dt>
                <dd className="text-red-600">
                  {user.banReason || "fără motiv"}
                  {user.banExpires && ` · până la ${formatDate(user.banExpires)}`}
                </dd>
              </>
            )}
          </dl>
        </Panel>

        <Panel title="Administrare">
          <UserAdminActions banned={Boolean(user.banned)} isSelf={admin.id === user.id} role={user.role} userId={user.id} />
        </Panel>

        <Panel title="Exerciții făcute cel mai des">
          {topExercises.length === 0 ? (
            <EmptyState>Niciun antrenament.</EmptyState>
          ) : (
            <ol className="space-y-1.5 text-sm">
              {topExercises.map((exercise, index) => (
                <li className="flex justify-between gap-2" key={exercise.id ?? index}>
                  <span className="truncate">{exercise.nameRo ?? exercise.name}</span>
                  <span className="shrink-0 text-gray-500">{exercise.count}×</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <Panel title="Programe">
        {enrollments.length === 0 ? (
          <EmptyState>Nu s-a înscris în niciun program.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Program</th>
                  <th>Înscris</th>
                  <th>Progres</th>
                  <th>Unde a ajuns</th>
                  <th>Stare</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((enrollment) => {
                  const totalSessions = enrollment.program.durationWeeks * enrollment.program.sessionsPerWeek;
                  const percent = totalSessions ? Math.min(100, Math.round((enrollment.completedSessions / totalSessions) * 100)) : 0;
                  return (
                    <tr key={enrollment.id}>
                      <td className="font-medium">{enrollment.program.titleEn}</td>
                      <td className="whitespace-nowrap">{formatDate(enrollment.enrolledAt)}</td>
                      <td className="min-w-[160px]">
                        <div className="flex items-center gap-2">
                          <progress className="progress progress-primary w-24" max={100} value={percent} />
                          <span className="text-xs">
                            {enrollment.completedSessions}/{totalSessions} sesiuni
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        săpt. {enrollment.currentWeek}, sesiunea {enrollment.currentSession}
                      </td>
                      <td>
                        {enrollment.completedAt ? (
                          <span className="badge badge-sm badge-success">terminat {formatDate(enrollment.completedAt)}</span>
                        ) : enrollment.isActive ? (
                          <span className="badge badge-sm badge-info">în curs</span>
                        ) : (
                          <span className="badge badge-sm badge-ghost">abandonat</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={`Măsurători corporale (${measurements.length})`}>
        <BodyProgress readOnly rows={toMeasurementRows(measurements)} />
      </Panel>

      <Panel title={`Poze de progres (${photos.length})`}>
        <ProgressPhotos enabled={isMediaConfigured()} photos={photos} readOnly />
      </Panel>

      <Panel title={`Antrenamente (${user._count.WorkoutSession})`}>
        {workouts.length === 0 ? (
          <EmptyState>Niciun antrenament.</EmptyState>
        ) : (
          <div className="space-y-3">
            {workouts.map((workout) => {
              const programSession = workout.userSessionProgress?.session;
              return (
                <details className="rounded-lg border border-gray-200 dark:border-gray-700" key={workout.id}>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="font-medium">{formatDateTime(workout.startedAt)}</span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                      <span>{workout.exercises.length} exerciții</span>
                      <span>· {formatDuration(workout.duration)}</span>
                      {!workout.endedAt && <span className="badge badge-sm badge-warning">neterminat</span>}
                      {programSession && (
                        <span className="badge badge-sm badge-outline">
                          {programSession.week.program.titleEn} · săpt. {programSession.week.weekNumber}
                        </span>
                      )}
                      {workout.rating && <span>· nota {workout.rating}/5</span>}
                    </span>
                  </summary>
                  <div className="space-y-2 border-t border-gray-200 px-3 py-2 text-sm dark:border-gray-700">
                    {workout.muscles.length > 0 && (
                      <p className="text-xs text-gray-500">Mușchi: {workout.muscles.map((muscle) => label(muscle)).join(", ")}</p>
                    )}
                    {workout.ratingComment && <p className="text-xs italic text-gray-600">„{workout.ratingComment}”</p>}
                    {workout.exercises.map((item) => (
                      <div key={item.id}>
                        <div className="font-medium">{item.exercise.nameRo ?? item.exercise.name}</div>
                        {item.sets.length === 0 ? (
                          <div className="text-xs text-gray-500">fără serii</div>
                        ) : (
                          <ol className="ml-4 list-decimal text-xs text-gray-700 dark:text-gray-300">
                            {item.sets.map((set) => (
                              <li key={set.id}>
                                {formatSet(set)} {set.completed ? "✓" : <span className="text-gray-400">(nebifată)</span>}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        )}
        <div className="mt-4">
          <Pagination
            basePath={`/admin/users/${user.id}`}
            page={page}
            pageSize={WORKOUTS_PER_PAGE}
            params={{}}
            total={user._count.WorkoutSession}
          />
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Exerciții favorite">
          {favorites.length === 0 ? (
            <EmptyState>Niciun favorit.</EmptyState>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {favorites.map(({ exercise }) => (
                <li className="badge badge-outline" key={exercise.id}>
                  {exercise.nameRo ?? exercise.name}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Răspunsuri la întrebările de început">
          {!preferences || Object.keys(preferences).length === 0 ? (
            <EmptyState>Nu a completat întrebările.</EmptyState>
          ) : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {Object.entries(preferences).map(([key, value]) => (
                <div className="contents" key={key}>
                  <dt className="text-gray-500">{PREFERENCE_LABELS[key] ?? key}</dt>
                  <dd className="break-words">{Array.isArray(value) ? value.join(", ") : String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>
      </div>
    </div>
  );
}
