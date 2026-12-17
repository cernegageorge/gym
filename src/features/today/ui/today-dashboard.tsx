"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Activity, CalendarDays, Dumbbell, Flame, Grid, Play, Plus, Repeat2, Scale, TrendingUp, Trophy } from "lucide-react";
import { useI18n } from "locales/client";

import type { WorkoutSession } from "@/shared/lib/workout-session/types/workout-session";

import { paths } from "@/shared/constants/paths";
import { useWorkoutSessions } from "@/features/workout-session/model/use-workout-sessions";
import { useRepeatWorkoutSession } from "@/features/workout-session/model/use-repeat-workout-session";

export interface TodayDashboardProps {
  firstName: string | null;
  /** The last weight the user logged on "Evoluția mea" (date as YYYY-MM-DD), or null when there is none. */
  latestWeight: { kg: number; measuredAt: string } | null;
}

const card = "rounded-2xl border border-slate-200 bg-base-100 p-4 dark:border-gray-800 dark:bg-gray-900/40";

/** Local calendar day "YYYY-MM-DD" of an ISO date. */
function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function isFinished(session: WorkoutSession) {
  return session.status !== "active" && !!session.endedAt;
}

/** Days in a row with a finished workout, ending today (or yesterday, so the streak survives until tonight). */
function currentStreak(sessions: WorkoutSession[]) {
  const days = new Set(sessions.filter(isFinished).map((s) => dayKey(new Date(s.startedAt))));
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function workoutsThisWeek(sessions: WorkoutSession[]) {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return sessions.filter((s) => isFinished(s) && new Date(s.startedAt) >= monday).length;
}

function formatDay(date: string) {
  return new Date(date).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" });
}

function daysAgo(date: string) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - start.getTime()) / 86_400_000);
  if (days <= 0) return "azi";
  if (days === 1) return "ieri";
  return `acum ${days} ${days < 20 ? "zile" : "de zile"}`;
}

export function TodayDashboard({ firstName, latestWeight }: TodayDashboardProps) {
  const t = useI18n();
  const repeatSession = useRepeatWorkoutSession();
  const { data: sessions = [], isLoading } = useWorkoutSessions();

  const activeSession = sessions.find((s) => s.status === "active");
  const lastFinished = sessions.find(isFinished);
  const streak = useMemo(() => currentStreak(sessions), [sessions]);
  const thisWeek = useMemo(() => workoutsThisWeek(sessions), [sessions]);
  const total = sessions.filter(isFinished).length;

  const muscleName = (muscle: string) => t(("workout_builder.muscles." + muscle.toLowerCase()) as keyof typeof t);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-5 sm:px-6">
      <div>
        <p className="text-sm capitalize text-slate-500 dark:text-slate-400">{formatDay(new Date().toISOString())}</p>
        <h1 className="text-2xl font-bold">{firstName ? `Salut, ${firstName}!` : "Salut!"}</h1>
      </div>

      {activeSession ? (
        <div className={`${card} border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40`}>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Ai un antrenament în curs</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Început {daysAgo(activeSession.startedAt)} la{" "}
            {new Date(activeSession.startedAt).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" })},{" "}
            {activeSession.exercises.length} exerciții
          </p>
          <Link className="btn btn-success mt-3 w-full gap-2 sm:w-auto" href={paths.workoutBuilder}>
            <Play className="h-5 w-5" />
            Continuă antrenamentul
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link className={`${card} group flex flex-col gap-2 !no-underline transition-colors hover:border-primary`} href={paths.workoutBuilder}>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-content">
              <Plus className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold">Antrenament nou</span>
            <span className="text-sm text-slate-500 dark:text-slate-400">Alegi echipamentul și mușchii, noi îți propunem exercițiile.</span>
          </Link>

          {lastFinished ? (
            <button
              className={`${card} flex flex-col gap-2 text-left transition-colors hover:border-primary`}
              onClick={() => repeatSession(lastFinished)}
              type="button"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-200">
                <Repeat2 className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold">Repetă ultimul antrenament</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {daysAgo(lastFinished.startedAt)}, {lastFinished.exercises.length} exerciții
                {lastFinished.muscles?.length > 0 && ` · ${lastFinished.muscles.map(muscleName).join(", ")}`}
              </span>
            </button>
          ) : (
            <Link className={`${card} flex flex-col gap-2 !no-underline transition-colors hover:border-primary`} href={paths.programs}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-200">
                <Grid className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold">Alege un program</span>
              <span className="text-sm text-slate-500 dark:text-slate-400">Antrenamente gata făcute, pe săptămâni.</span>
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Flame, label: streak === 1 ? "zi la rând" : "zile la rând", value: streak, color: "text-orange-500" },
          { icon: CalendarDays, label: "săptămâna asta", value: thisWeek, color: "text-blue-500" },
          { icon: Trophy, label: "în total", value: total, color: "text-amber-500" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div className={`${card} text-center`} key={label}>
            <Icon className={`mx-auto h-5 w-5 ${color}`} />
            <p className="mt-1 text-2xl font-bold tabular-nums">{isLoading ? "–" : value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      <Link className={`${card} flex items-center gap-3 !no-underline transition-colors hover:border-primary`} href={paths.progress}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-900 dark:text-violet-200">
          {latestWeight ? <Scale className="h-5 w-5" /> : <TrendingUp className="h-5 w-5" />}
        </span>
        <span className="flex-1">
          <span className="block font-bold">Evoluția mea</span>
          <span className="block text-sm text-slate-500 dark:text-slate-400">
            {latestWeight
              ? `${latestWeight.kg.toLocaleString("ro-RO")} kg, notat ${daysAgo(latestWeight.measuredAt)}`
              : "Notează-ți greutatea și măsurătorile ca să-ți vezi progresul."}
          </span>
        </span>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link className={`${card} flex items-center gap-2 !no-underline transition-colors hover:border-primary`} href={paths.programs}>
          <Dumbbell className="h-5 w-5 text-slate-500" />
          <span className="font-semibold">Programe</span>
        </Link>
        <Link className={`${card} flex items-center gap-2 !no-underline transition-colors hover:border-primary`} href="/statistici">
          <Activity className="h-5 w-5 text-slate-500" />
          <span className="font-semibold">Statistici</span>
        </Link>
      </div>
    </div>
  );
}
