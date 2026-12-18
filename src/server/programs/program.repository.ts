import { ProgramVisibility } from "@prisma/client";

import { prisma } from "@/server/db";

// A program is reachable by any of its localized slugs.
const anySlug = (slug: string) => [
  { slug },
  { slugEn: slug },
  { slugEs: slug },
  { slugPt: slug },
  { slugRu: slug },
  { slugZhCn: slug },
];

const published = { visibility: ProgramVisibility.PUBLISHED, isActive: true };

const orderedWeeksWithSessions = {
  weeks: {
    include: { sessions: { orderBy: { sessionNumber: "asc" as const } } },
    orderBy: { weekNumber: "asc" as const },
  },
};

// ---------- Catalog (public pages) ----------

export function findPublishedProgramDetail(slug: string) {
  return prisma.program.findFirst({
    where: { OR: anySlug(slug), ...published },
    include: {
      coaches: { orderBy: { order: "asc" } },
      weeks: {
        include: {
          sessions: {
            include: { exercises: { include: { suggestedSets: true } } },
            orderBy: { sessionNumber: "asc" },
          },
        },
        orderBy: { weekNumber: "asc" },
      },
      enrollments: { select: { id: true } },
    },
  });
}

export function findPublishedPrograms() {
  return prisma.program.findMany({
    where: published,
    include: {
      weeks: {
        include: {
          sessions: { include: { exercises: { include: { suggestedSets: true } } } },
        },
      },
      enrollments: { select: { id: true } },
    },
    // Easiest first (PostgreSQL sorts an enum in declaration order), then in the order they were added.
    orderBy: [{ isPremium: "desc" }, { level: "asc" }, { createdAt: "asc" }],
  });
}

export function findPublishedSessionBySlug(programSlug: string, sessionSlugField: string, sessionSlug: string) {
  return prisma.programSession.findFirst({
    where: {
      [sessionSlugField]: sessionSlug,
      week: { program: { OR: anySlug(programSlug), ...published } },
    },
    include: {
      week: {
        include: {
          program: {
            select: {
              id: true,
              description: true,
              descriptionEn: true,
              descriptionEs: true,
              descriptionPt: true,
              descriptionRu: true,
              descriptionZhCn: true,
              title: true,
              titleEn: true,
              titleEs: true,
              titlePt: true,
              titleRu: true,
              titleZhCn: true,
              slug: true,
              slugEn: true,
              slugEs: true,
              slugPt: true,
              slugRu: true,
              slugZhCn: true,
            },
          },
        },
      },
      exercises: {
        include: {
          exercise: {
            include: { attributes: { include: { attributeName: true, attributeValue: true } } },
          },
          suggestedSets: { orderBy: { setIndex: "asc" } },
        },
        orderBy: { order: "asc" },
      },
    },
  });
}

export function findPublishedProgramsForSitemap() {
  return prisma.program.findMany({
    where: published,
    select: {
      slug: true,
      slugEn: true,
      slugEs: true,
      slugPt: true,
      slugRu: true,
      slugZhCn: true,
      updatedAt: true,
      weeks: {
        select: {
          weekNumber: true,
          sessions: {
            select: { slug: true, slugEn: true, slugEs: true, slugPt: true, slugRu: true, slugZhCn: true },
            orderBy: { sessionNumber: "asc" },
          },
        },
        orderBy: { weekNumber: "asc" },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export function findPublishedProgramId(slug: string) {
  return prisma.program.findFirst({
    where: { OR: anySlug(slug), ...published },
    select: { id: true },
  });
}

// Exact (default-locale) slug, any visibility: what the mobile enrollment endpoints have always matched.
export function findProgramBySlug(slug: string) {
  return prisma.program.findUnique({
    where: { slug },
    select: { id: true, participantCount: true },
  });
}

// ---------- Enrollment ----------

export function findEnrollment(userId: string, programId: string) {
  return prisma.userProgramEnrollment.findUnique({
    where: { userId_programId: { userId, programId } },
  });
}

export function findEnrollmentWithProgress(userId: string, programId: string) {
  return prisma.userProgramEnrollment.findUnique({
    where: { userId_programId: { userId, programId } },
    include: {
      sessionProgress: { include: { session: true, workoutSession: true } },
      program: { include: orderedWeeksWithSessions },
    },
  });
}

export function createEnrollment(userId: string, programId: string) {
  return prisma.userProgramEnrollment.create({
    data: { userId, programId },
    include: { program: true },
  });
}

export async function incrementParticipantCount(programId: string) {
  const program = await prisma.program.update({
    where: { id: programId },
    data: { participantCount: { increment: 1 } },
    select: { participantCount: true },
  });

  return program.participantCount;
}

export function findUserEnrollment(enrollmentId: string, userId: string) {
  return prisma.userProgramEnrollment.findFirst({
    where: { id: enrollmentId, userId },
    include: { program: true },
  });
}

export function updateEnrollment(
  enrollmentId: string,
  data: { currentWeek: number; currentSession: number; completedSessions?: number; completedAt?: Date | null; isActive?: boolean },
) {
  return prisma.userProgramEnrollment.update({
    where: { id: enrollmentId },
    data,
  });
}

// ---------- Session progress ----------

export function findSessionProgress(enrollmentId: string, sessionId: string) {
  return prisma.userSessionProgress.findUnique({
    where: { enrollmentId_sessionId: { enrollmentId, sessionId } },
  });
}

export function findProgramSessionWithExercises(sessionId: string) {
  return prisma.programSession.findUnique({
    where: { id: sessionId },
    include: {
      week: true,
      exercises: {
        include: {
          exercise: {
            include: { attributes: { include: { attributeName: true, attributeValue: true } } },
          },
          suggestedSets: { orderBy: { setIndex: "asc" } },
        },
        orderBy: { order: "asc" },
      },
    },
  });
}

export function createSessionProgress(enrollmentId: string, sessionId: string) {
  return prisma.userSessionProgress.create({
    data: { enrollmentId, sessionId },
  });
}

export function findSessionProgressWithProgram(progressId: string) {
  return prisma.userSessionProgress.findUnique({
    where: { id: progressId },
    include: {
      enrollment: { include: { program: { include: orderedWeeksWithSessions } } },
      session: { include: { week: true } },
    },
  });
}

export function markSessionProgressCompleted(progressId: string, workoutSessionId: string) {
  return prisma.userSessionProgress.update({
    where: { id: progressId },
    data: { completedAt: new Date(), workoutSessionId },
  });
}

export function countCompletedSessions(enrollmentId: string) {
  return prisma.userSessionProgress.count({
    where: { enrollmentId, completedAt: { not: null } },
  });
}
