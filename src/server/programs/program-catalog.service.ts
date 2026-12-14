import { Locale } from "locales/types";

import * as repo from "./program.repository";

import type { ExerciseAttributeValueEnum, ProgramLevel } from "@prisma/client";

import { getLocaleSuffix } from "@/shared/types/i18n.types";
import { SessionDetailResponse } from "@/entities/program/types/program.types";



/**
 * Published programs as the public pages, the sitemap and the API show them.
 * Read-only: every function answers null or [] on a database error, as the pages expect.
 */
export interface ProgramDetail {
  id: string;
  slug: string;
  slugEn: string;
  slugEs: string;
  slugPt: string;
  slugRu: string;
  slugZhCn: string;
  title: string;
  titleEn: string;
  titleEs: string;
  titlePt: string;
  titleRu: string;
  titleZhCn: string;
  description: string;
  descriptionEn: string;
  descriptionEs: string;
  descriptionPt: string;
  descriptionRu: string;
  descriptionZhCn: string;
  category: string;
  image: string;
  level: ProgramLevel;
  type: ExerciseAttributeValueEnum;
  durationWeeks: number;
  sessionsPerWeek: number;
  sessionDurationMin: number;
  equipment: ExerciseAttributeValueEnum[];
  isPremium: boolean;
  emoji?: string;
  participantCount: number;
  totalEnrollments: number;
  coaches: Array<{
    id: string;
    name: string;
    image: string;
    order: number;
  }>;
  weeks: Array<{
    id: string;
    weekNumber: number;
    title: string;
    description: string;
    sessions: Array<{
      id: string;
      sessionNumber: number;
      title: string;
      titleEn: string;
      titleEs: string;
      titlePt: string;
      titleRu: string;
      titleZhCn: string;
      description: string;
      descriptionEn: string;
      descriptionEs: string;
      descriptionPt: string;
      descriptionRu: string;
      descriptionZhCn: string;
      slug: string;
      slugEn: string;
      slugEs: string;
      slugPt: string;
      slugRu: string;
      slugZhCn: string;
      equipment: ExerciseAttributeValueEnum[];
      estimatedMinutes: number;
      isPremium: boolean;
      totalExercises: number;
    }>;
  }>;
}

export async function getPublishedProgramDetail(slug: string): Promise<ProgramDetail | null> {
  try {
    const program = await repo.findPublishedProgramDetail(slug);

    if (!program) {
      return null;
    }

    return {
      id: program.id,
      slug: program.slug,
      slugEn: program.slugEn,
      slugEs: program.slugEs,
      slugPt: program.slugPt,
      slugRu: program.slugRu,
      slugZhCn: program.slugZhCn,
      title: program.title,
      titleEn: program.titleEn,
      titleEs: program.titleEs,
      titlePt: program.titlePt,
      titleRu: program.titleRu,
      titleZhCn: program.titleZhCn,
      description: program.description,
      descriptionEn: program.descriptionEn,
      descriptionEs: program.descriptionEs,
      descriptionPt: program.descriptionPt,
      descriptionRu: program.descriptionRu,
      descriptionZhCn: program.descriptionZhCn,
      category: program.category,
      image: program.image,
      level: program.level,
      type: program.type,
      durationWeeks: program.durationWeeks,
      sessionsPerWeek: program.sessionsPerWeek,
      sessionDurationMin: program.sessionDurationMin,
      equipment: program.equipment,
      isPremium: program.isPremium,
      participantCount: program.participantCount,
      totalEnrollments: program.enrollments.length,
      coaches: program.coaches.map((coach) => ({
        id: coach.id,
        name: coach.name,
        image: coach.image,
        order: coach.order,
      })),
      weeks: program.weeks.map((week) => ({
        id: week.id,
        weekNumber: week.weekNumber,
        title: week.title,
        titleEn: week.titleEn,
        titleEs: week.titleEs,
        titlePt: week.titlePt,
        titleRu: week.titleRu,
        titleZhCn: week.titleZhCn,
        description: week.description,
        descriptionEn: week.descriptionEn,
        descriptionEs: week.descriptionEs,
        descriptionPt: week.descriptionPt,
        descriptionRu: week.descriptionRu,
        descriptionZhCn: week.descriptionZhCn,
        sessions: week.sessions.map((session) => ({
          id: session.id,
          sessionNumber: session.sessionNumber,
          title: session.title,
          titleEn: session.titleEn,
          titleEs: session.titleEs,
          titlePt: session.titlePt,
          titleRu: session.titleRu,
          titleZhCn: session.titleZhCn,
          description: session.description,
          descriptionEn: session.descriptionEn,
          descriptionEs: session.descriptionEs,
          descriptionPt: session.descriptionPt,
          descriptionRu: session.descriptionRu,
          descriptionZhCn: session.descriptionZhCn,
          slug: session.slug,
          slugEn: session.slugEn,
          slugEs: session.slugEs,
          slugPt: session.slugPt,
          slugRu: session.slugRu,
          slugZhCn: session.slugZhCn,
          equipment: session.equipment,
          estimatedMinutes: session.estimatedMinutes,
          isPremium: session.isPremium,
          totalExercises: session.exercises.length,
        })),
      })),
    };
  } catch (error) {
    console.error("Error fetching program by slug:", error);
    return null;
  }
}

export interface PublicProgram {
  id: string;

  slug: string;
  slugEn: string;
  slugEs: string;
  slugPt: string;
  slugRu: string;
  slugZhCn: string;

  title: string;
  titleEn: string;
  titleEs: string;
  titlePt: string;
  titleRu: string;
  titleZhCn: string;

  description: string;
  descriptionEn: string;
  descriptionEs: string;
  descriptionPt: string;
  descriptionRu: string;
  descriptionZhCn: string;

  category: string;
  image: string;
  level: string;
  type: string;
  durationWeeks: number;
  sessionsPerWeek: number;
  sessionDurationMin: number;
  equipment: string[];
  isPremium: boolean;
  participantCount: number;
  totalWeeks: number;
  totalSessions: number;
  totalExercises: number;
  totalEnrollments: number;
}

export async function getPublicPrograms(): Promise<PublicProgram[]> {
  try {
    const programs = await repo.findPublishedPrograms();

    return programs.map((program) => ({
      id: program.id,

      slug: program.slug,
      slugEn: program.slugEn,
      slugEs: program.slugEs,
      slugPt: program.slugPt,
      slugRu: program.slugRu,
      slugZhCn: program.slugZhCn,

      title: program.title,
      titleEn: program.titleEn,
      titleEs: program.titleEs,
      titlePt: program.titlePt,
      titleRu: program.titleRu,
      titleZhCn: program.titleZhCn,

      description: program.description,
      descriptionEn: program.descriptionEn,
      descriptionEs: program.descriptionEs,
      descriptionPt: program.descriptionPt,
      descriptionRu: program.descriptionRu,
      descriptionZhCn: program.descriptionZhCn,

      category: program.category,
      image: program.image,
      level: program.level,
      type: program.type,
      durationWeeks: program.durationWeeks,
      sessionsPerWeek: program.sessionsPerWeek,
      sessionDurationMin: program.sessionDurationMin,
      equipment: program.equipment,
      isPremium: program.isPremium,
      participantCount: program.participantCount,
      totalWeeks: program.weeks.length,
      totalSessions: program.weeks.reduce((acc, week) => acc + week.sessions.length, 0),
      totalExercises: program.weeks.reduce(
        (acc, week) => acc + week.sessions.reduce((sessAcc, session) => sessAcc + session.exercises.length, 0),
        0,
      ),
      totalEnrollments: program.enrollments.length,
    }));
  } catch (error) {
    console.error("Error fetching public programs:", error);
    return [];
  }
}

/**
 * Get session details by slug with proper i18n support
 * Uses locale-specific slug fields for search
 */
export async function getPublishedSessionDetail(
  programSlug: string,
  sessionSlug: string,
  locale: Locale = "fr",
): Promise<SessionDetailResponse | null> {
  try {
    // Determine slug field based on locale
    const suffix = getLocaleSuffix(locale);
    const sessionSlugField = suffix ? `slug${suffix}` : "slug";

    // Find session with all related data
    const session = await repo.findPublishedSessionBySlug(programSlug, sessionSlugField, sessionSlug);

    if (!session) {
      return null;
    }

    // adapt to response type
    return {
      session: {
        id: session.id,
        weekId: session.weekId,
        sessionNumber: session.sessionNumber,
        title: session.title,
        titleEn: session.titleEn,
        titleEs: session.titleEs,
        titlePt: session.titlePt,
        titleRu: session.titleRu,
        titleZhCn: session.titleZhCn,
        description: session.description,
        descriptionEn: session.descriptionEn,
        descriptionEs: session.descriptionEs,
        descriptionPt: session.descriptionPt,
        descriptionRu: session.descriptionRu,
        descriptionZhCn: session.descriptionZhCn,
        slug: session.slug,
        slugEn: session.slugEn,
        slugEs: session.slugEs,
        slugPt: session.slugPt,
        slugRu: session.slugRu,
        slugZhCn: session.slugZhCn,
        equipment: session.equipment,
        estimatedMinutes: session.estimatedMinutes,
        isPremium: session.isPremium,
        exercises: session.exercises.map((ex) => ({
          id: ex.id,
          sessionId: ex.sessionId,
          exerciseId: ex.exerciseId,
          order: ex.order,
          instructions: ex.instructions,
          instructionsEn: ex.instructionsEn,
          instructionsEs: ex.instructionsEs,
          instructionsPt: ex.instructionsPt,
          instructionsRu: ex.instructionsRu,
          instructionsZhCn: ex.instructionsZhCn,
          exercise: {
            id: ex.exercise.id,
            name: ex.exercise.name,
            nameEn: ex.exercise.nameEn || "",
            nameEs: ex.exercise.nameEn || "", // TODO: Fix when DB has proper values
            namePt: ex.exercise.nameEn || "",
            nameRu: ex.exercise.nameEn || "",
            nameZhCn: ex.exercise.nameEn || "",
            description: ex.exercise.description || "",
            descriptionEn: ex.exercise.descriptionEn || "",
            descriptionEs: ex.exercise.descriptionEn || "", // TODO: Fix when DB has proper values
            descriptionPt: ex.exercise.descriptionEn || "",
            descriptionRu: ex.exercise.descriptionEn || "",
            descriptionZhCn: ex.exercise.descriptionEn || "",
            fullVideoUrl: ex.exercise.fullVideoUrl,
            fullVideoImageUrl: ex.exercise.fullVideoImageUrl,
            introduction: null,
            introductionEn: null,
            slug: null,
            slugEn: null,
            createdAt: ex.exercise.createdAt,
            updatedAt: ex.exercise.updatedAt,
            attributes: ex.exercise.attributes.map((attr) => ({
              id: attr.id,
              exerciseId: attr.exerciseId,
              attributeNameId: attr.attributeNameId,
              attributeValueId: attr.attributeValueId,
              attributeName: attr.attributeName.name,
              attributeValue: attr.attributeValue.value,
            })),
          },
          suggestedSets: ex.suggestedSets.map((set) => ({
            id: set.id,
            programSessionExerciseId: set.programSessionExerciseId,
            programExerciseId: set.programSessionExerciseId,
            setIndex: set.setIndex,
            types: set.types,
            valuesInt: set.valuesInt,
            valuesSec: set.valuesSec,
            units: set.units,
          })),
        })),
      },
      program: {
        id: session.week.program.id,
        title: session.week.program.title,
        titleEn: session.week.program.titleEn,
        titleEs: session.week.program.titleEs,
        titlePt: session.week.program.titlePt,
        titleRu: session.week.program.titleRu,
        titleZhCn: session.week.program.titleZhCn,
        description: session.week.program.description,
        descriptionEn: session.week.program.descriptionEn,
        descriptionEs: session.week.program.descriptionEs,
        descriptionPt: session.week.program.descriptionPt,
        descriptionRu: session.week.program.descriptionRu,
        descriptionZhCn: session.week.program.descriptionZhCn,
        slug: session.week.program.slug,
        slugEn: session.week.program.slugEn,
        slugEs: session.week.program.slugEs,
        slugPt: session.week.program.slugPt,
        slugRu: session.week.program.slugRu,
        slugZhCn: session.week.program.slugZhCn,
      },
      week: {
        id: session.week.id,
        weekNumber: session.week.weekNumber,
        title: session.week.title,
        titleEn: session.week.titleEn,
        titleEs: session.week.titleEs,
        titlePt: session.week.titlePt,
        titleRu: session.week.titleRu,
        titleZhCn: session.week.titleZhCn,
        description: session.week.description,
        descriptionEn: session.week.descriptionEn,
        descriptionEs: session.week.descriptionEs,
        descriptionPt: session.week.descriptionPt,
        descriptionRu: session.week.descriptionRu,
        descriptionZhCn: session.week.descriptionZhCn,
        programId: session.week.programId,
      },
    };
  } catch (error) {
    console.error("Error fetching session by slug:", error);
    return null;
  }
}

export interface SitemapProgramData {
  slug: string;
  slugEn: string;
  slugEs: string;
  slugPt: string;
  slugRu: string;
  slugZhCn: string;
  updatedAt: Date;
  weeks: {
    weekNumber: number;
    sessions: {
      slug: string;
      slugEn: string;
      slugEs: string;
      slugPt: string;
      slugRu: string;
      slugZhCn: string;
      // updatedAt: Date; // TODO: add this back in when we have a way to update the sitemap
    }[];
  }[];
}

export async function getSitemapData(): Promise<SitemapProgramData[]> {
  try {
    const programs = await repo.findPublishedProgramsForSitemap();

    return programs;
  } catch (error) {
    console.error("Error fetching sitemap data:", error);
    return [];
  }
}
