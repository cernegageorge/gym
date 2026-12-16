import Link from "next/link";
import { Activity, CalendarCheck, Dumbbell, ListChecks, UserPlus, Users } from "lucide-react";

import {
  getDailyActivity,
  getDashboardStats,
  getProgramEnrollmentCounts,
  getRecentUsers,
  getRecentWorkouts,
  getTopExercises,
} from "@/server/admin/admin-dashboard.repository";
import { DailyBars, EmptyState, PageHeader, Panel, StatCard } from "@/features/admin/shared/ui/admin-ui";
import { formatDate, formatDateTime, formatDuration, formatNumber } from "@/features/admin/shared/lib/format";

export const dynamic = "force-dynamic";

const VISIBILITY_LABELS = { DRAFT: "ciornă", PUBLISHED: "publicat", ARCHIVED: "arhivat" } as const;

const dayLabel = (day: string) => {
  const [, month, date] = day.split("-");
  return `${Number(date)}.${month}`;
};

export default async function AdminDashboard() {
  const [stats, daily, topExercises, programs, recentUsers, recentWorkouts] = await Promise.all([
    getDashboardStats(),
    getDailyActivity(30),
    getTopExercises(30),
    getProgramEnrollmentCounts(),
    getRecentUsers(),
    getRecentWorkouts(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader description="Ce se întâmplă pe site: utilizatori, antrenamente, programe." title="Tablou de bord" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          hint={`+${stats.users.newWeek} în 7 zile · +${stats.users.newMonth} în 30 de zile`}
          href="/admin/users"
          icon={Users}
          label="Utilizatori"
          value={formatNumber(stats.users.total)}
        />
        <StatCard
          hint={`${stats.users.activeMonth} în ultimele 30 de zile`}
          icon={Activity}
          label="Activi în 7 zile"
          tone="green"
          value={formatNumber(stats.users.activeWeek)}
        />
        <StatCard
          hint={`${stats.workouts.week} în 7 zile · ${stats.workouts.month} în 30 de zile · ${stats.workouts.finished} terminate`}
          icon={Dumbbell}
          label="Antrenamente"
          tone="purple"
          value={formatNumber(stats.workouts.total)}
        />
        <StatCard
          hint={`${stats.enrollments.active} în curs · ${stats.enrollments.completed} terminate`}
          href="/admin/programs"
          icon={CalendarCheck}
          label="Înscrieri în programe"
          tone="amber"
          value={formatNumber(stats.enrollments.total)}
        />
        <StatCard
          hint={`${stats.programs.DRAFT} ciorne · ${stats.programs.ARCHIVED} arhivate`}
          href="/admin/programs"
          icon={ListChecks}
          label="Programe publicate"
          tone="slate"
          value={stats.programs.PUBLISHED}
        />
        <StatCard
          hint={`${formatNumber(stats.exercises.withoutMedia)} fără imagine sau clip`}
          href="/admin/exercises"
          icon={Dumbbell}
          label="Exerciții"
          tone="rose"
          value={formatNumber(stats.exercises.total)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Antrenamente pe zi (ultimele 30 de zile)">
          <DailyBars data={daily.map((point) => ({ label: dayLabel(point.day), value: point.workouts }))} />
        </Panel>
        <Panel title="Conturi noi pe zi (ultimele 30 de zile)">
          <DailyBars color="bg-emerald-500" data={daily.map((point) => ({ label: dayLabel(point.day), value: point.signups }))} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          actions={
            <Link className="text-xs text-blue-600 hover:underline" href="/admin/users">
              Toți utilizatorii
            </Link>
          }
          title="Conturi noi"
        >
          {recentUsers.length === 0 ? (
            <EmptyState>Niciun cont încă.</EmptyState>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {recentUsers.map((user) => (
                <li className="flex items-center justify-between gap-2 py-2 text-sm" key={user.id}>
                  <Link className="min-w-0 hover:underline" href={`/admin/users/${user.id}`}>
                    <div className="truncate font-medium text-gray-900 dark:text-white">{user.name || "(fără nume)"}</div>
                    <div className="truncate text-xs text-gray-500">{user.email}</div>
                  </Link>
                  <span className="shrink-0 text-xs text-gray-500">{formatDate(user.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Ultimele antrenamente">
          {recentWorkouts.length === 0 ? (
            <EmptyState>Niciun antrenament încă.</EmptyState>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {recentWorkouts.map((workout) => (
                <li className="flex items-center justify-between gap-2 py-2 text-sm" key={workout.id}>
                  <Link className="min-w-0 hover:underline" href={`/admin/users/${workout.user.id}`}>
                    <div className="truncate font-medium text-gray-900 dark:text-white">{workout.user.name || workout.user.email}</div>
                    <div className="text-xs text-gray-500">
                      {workout._count.exercises} exerciții · {formatDuration(workout.duration)}
                      {!workout.endedAt && " · neterminat"}
                    </div>
                  </Link>
                  <span className="shrink-0 text-xs text-gray-500">{formatDateTime(workout.startedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Cele mai făcute exerciții (30 de zile)">
          {topExercises.length === 0 ? (
            <EmptyState>Niciun antrenament în ultimele 30 de zile.</EmptyState>
          ) : (
            <ol className="space-y-2 text-sm">
              {topExercises.map((exercise, index) => (
                <li className="flex justify-between gap-2" key={exercise.id ?? index}>
                  <span className="truncate">
                    {index + 1}. {exercise.nameRo ?? exercise.name}
                  </span>
                  <span className="shrink-0 font-semibold">{exercise.count}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel
          actions={
            <Link className="text-xs text-blue-600 hover:underline" href="/admin/programs">
              Gestionează programele
            </Link>
          }
          title="Programe și înscrieri"
        >
          {programs.length === 0 ? (
            <EmptyState>Niciun program.</EmptyState>
          ) : (
            <ul className="space-y-2 text-sm">
              {programs.map((program) => (
                <li className="flex justify-between gap-2" key={program.id}>
                  <span className="truncate">
                    {program.titleEn} <span className="text-xs text-gray-500">({VISIBILITY_LABELS[program.visibility]})</span>
                  </span>
                  <span className="shrink-0 font-semibold">{program._count.enrollments}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <p className="text-xs text-gray-500">
        <UserPlus className="mr-1 inline h-3 w-3" />
        Zilele sunt calculate în ora României.
      </p>
    </div>
  );
}
