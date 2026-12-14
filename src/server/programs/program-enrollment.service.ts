
import * as repo from "./program.repository";
import { computeEnrollmentStats, computeNextPosition } from "./program-progress";

import { ServerError } from "@/server/errors";

/**
 * Enrollment in a program and progress through its sessions.
 * Every function takes the id of the user the caller authenticated; none reads a session itself.
 */

export async function enrollUserInProgram(userId: string, programId: string) {
  const existingEnrollment = await repo.findEnrollment(userId, programId);

  if (existingEnrollment) {
    return { enrollment: existingEnrollment, isNew: false as const, programSlug: null, participantCount: null };
  }

  const { program, ...enrollment } = await repo.createEnrollment(userId, programId);
  const participantCount = await repo.incrementParticipantCount(programId);

  return { enrollment, isNew: true as const, programSlug: program.slug, participantCount };
}

export async function enrollUserInProgramBySlug(userId: string, slug: string) {
  const program = await repo.findProgramBySlug(slug);

  if (!program) {
    throw new ServerError("NOT_FOUND", "Program not found");
  }

  const result = await enrollUserInProgram(userId, program.id);

  return {
    enrollment: result.enrollment,
    isNew: result.isNew,
    totalEnrollments: result.participantCount ?? program.participantCount,
  };
}

export async function getEnrollmentBySlug(userId: string, slug: string) {
  const program = await repo.findProgramBySlug(slug);

  if (!program) {
    throw new ServerError("NOT_FOUND", "Program not found");
  }

  return repo.findEnrollment(userId, program.id);
}

export async function getProgramProgress(userId: string, programId: string) {
  const enrollment = await repo.findEnrollmentWithProgress(userId, programId);

  if (!enrollment) {
    return null;
  }

  return { enrollment, stats: computeEnrollmentStats(enrollment) };
}

/** Progress in a published program, found by any of its slugs. Throws NOT_FOUND for an unknown program. */
export async function getProgramProgressBySlug(userId: string, slug: string) {
  const program = await repo.findPublishedProgramId(slug);

  if (!program) {
    throw new ServerError("NOT_FOUND", "Program not found");
  }

  return getProgramProgress(userId, program.id);
}

export async function startProgramSession(userId: string, enrollmentId: string, sessionId: string) {
  const enrollment = await repo.findUserEnrollment(enrollmentId, userId);

  if (!enrollment) {
    throw new ServerError("NOT_FOUND", "Enrollment not found");
  }

  const existingProgress = await repo.findSessionProgress(enrollmentId, sessionId);

  if (existingProgress) {
    return { sessionProgress: existingProgress, isNew: false as const, programSlug: enrollment.program.slug };
  }

  const programSession = await repo.findProgramSessionWithExercises(sessionId);

  // Reject a sessionId that doesn't belong to the program the enrollment is for; otherwise
  // we'd create a UserSessionProgress pointing at a session from another program and
  // overwrite the user's currentWeek/currentSession with that program's values.
  if (!programSession || programSession.week.programId !== enrollment.program.id) {
    throw new ServerError("NOT_FOUND", "Session not found");
  }

  const sessionProgress = await repo.createSessionProgress(enrollmentId, sessionId);

  await repo.updateEnrollment(enrollmentId, {
    currentWeek: programSession.week.weekNumber,
    currentSession: programSession.sessionNumber,
  });

  return { sessionProgress, isNew: true as const, sessionData: programSession, programSlug: enrollment.program.slug };
}

export async function completeProgramSession(userId: string, sessionProgressId: string, workoutSessionId: string) {
  const sessionProgress = await repo.findSessionProgressWithProgram(sessionProgressId);

  if (!sessionProgress || sessionProgress.enrollment.userId !== userId) {
    throw new ServerError("NOT_FOUND", "Session progress not found");
  }

  const updatedProgress = await repo.markSessionProgressCompleted(sessionProgressId, workoutSessionId);

  const { enrollment } = sessionProgress;
  const completedSessionsCount = await repo.countCompletedSessions(enrollment.id);

  const position = computeNextPosition(
    enrollment.program.weeks,
    sessionProgress.session.week.weekNumber,
    sessionProgress.session.sessionNumber,
    completedSessionsCount,
  );

  await repo.updateEnrollment(enrollment.id, {
    completedSessions: completedSessionsCount,
    currentWeek: position.currentWeek,
    currentSession: position.currentSession,
    completedAt: position.isCompleted ? new Date() : null,
    isActive: !position.isCompleted,
  });

  return {
    sessionProgress: updatedProgress,
    isCompleted: position.isCompleted,
    nextWeek: position.nextWeek,
    nextSession: position.nextSession,
    programSlug: enrollment.program.slug,
  };
}
