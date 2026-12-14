interface WeekShape {
  weekNumber: number;
  sessions: readonly unknown[];
}

export interface EnrollmentStats {
  totalSessions: number;
  completedSessions: number;
  completionPercentage: number;
  currentWeek: number;
  currentSession: number;
  isProgramCompleted: boolean;
}

export function countProgramSessions(weeks: readonly WeekShape[]): number {
  return weeks.reduce((acc, week) => acc + week.sessions.length, 0);
}

export function computeEnrollmentStats(enrollment: {
  currentWeek: number;
  currentSession: number;
  program: { weeks: readonly WeekShape[] };
  sessionProgress: readonly { completedAt: Date | null }[];
}): EnrollmentStats {
  const totalSessions = countProgramSessions(enrollment.program.weeks);
  const completedSessions = enrollment.sessionProgress.filter((progress) => progress.completedAt !== null).length;
  const completionPercentage = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  return {
    totalSessions,
    completedSessions,
    completionPercentage,
    currentWeek: enrollment.currentWeek,
    currentSession: enrollment.currentSession,
    // All sessions done. A program without sessions is never "completed".
    isProgramCompleted: totalSessions > 0 && completedSessions === totalSessions,
  };
}

export interface NextPosition {
  isCompleted: boolean;
  /** Where the enrollment points after this session: the next session, or the finished one once the program is done. */
  currentWeek: number;
  currentSession: number;
  nextWeek: number | null;
  nextSession: number | null;
}

/**
 * Where an enrollment goes after the session (week, session) is completed,
 * given how many of the program's sessions are now done.
 */
export function computeNextPosition(
  weeks: readonly WeekShape[],
  week: number,
  session: number,
  completedSessionsCount: number,
): NextPosition {
  let nextWeek = week;
  let nextSession = session + 1;

  const sessionsInWeek = weeks.find((w) => w.weekNumber === week)?.sessions.length || 0;
  const maxWeek = Math.max(...weeks.map((w) => w.weekNumber));

  if (nextSession > sessionsInWeek) {
    // Clamp to the program's last week so out-of-order completion can't strand
    // the user on a "ghost week" that has no sessions.
    nextWeek = Math.min(week + 1, maxWeek);
    nextSession = 1;
  }

  const isCompleted = completedSessionsCount >= countProgramSessions(weeks);

  return isCompleted
    ? { isCompleted, currentWeek: week, currentSession: session, nextWeek: null, nextSession: null }
    : { isCompleted, currentWeek: nextWeek, currentSession: nextSession, nextWeek, nextSession };
}
