import { ProgramVisibility } from "@prisma/client";


import { countProgramSessions } from "./program-progress";
import * as repo from "./program-admin.repository";

import type { ExerciseAttributeValueEnum, ProgramLevel, WorkoutSetType, WorkoutSetUnit } from "@prisma/client";

import { generateSlug } from "@/shared/lib/slug";
import { ServerError } from "@/server/errors";

/**
 * Program editing for the admin pages. Callers check the admin role first:
 * nothing here looks at who is asking. Error messages are the ones the admin UI shows.
 */

interface LocalizedTexts {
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
}

export interface ProgramInput extends LocalizedTexts {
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
}

const PROGRAM_NAME_TAKEN = "Există deja un program cu acest nume.";

function programSlugs(data: LocalizedTexts): repo.ProgramSlugs {
  return {
    slug: generateSlug(data.title),
    slugEn: generateSlug(data.titleEn),
    slugEs: generateSlug(data.titleEs),
    slugPt: generateSlug(data.titlePt),
    slugRu: generateSlug(data.titleRu),
    slugZhCn: generateSlug(data.titleZhCn),
  };
}

function programFields(data: ProgramInput) {
  return {
    title: data.title,
    titleEn: data.titleEn,
    titleEs: data.titleEs,
    titlePt: data.titlePt,
    titleRu: data.titleRu,
    titleZhCn: data.titleZhCn,
    description: data.description,
    descriptionEn: data.descriptionEn,
    descriptionEs: data.descriptionEs,
    descriptionPt: data.descriptionPt,
    descriptionRu: data.descriptionRu,
    descriptionZhCn: data.descriptionZhCn,
    category: data.category,
    image: data.image,
    level: data.level,
    type: data.type,
    durationWeeks: data.durationWeeks,
    sessionsPerWeek: data.sessionsPerWeek,
    sessionDurationMin: data.sessionDurationMin,
    equipment: data.equipment,
    isPremium: data.isPremium,
  };
}

/** Creates a program as a draft. Its slugs come from its titles and must be free in every language. */
export async function createProgram(data: ProgramInput & { coaches?: { name: string; image: string; order: number }[] }) {
  const slugs = programSlugs(data);

  if (await repo.findProgramUsingSlugs(slugs)) {
    throw new ServerError("BAD_REQUEST", PROGRAM_NAME_TAKEN);
  }

  return repo.createProgram({ ...slugs, ...programFields(data) }, data.coaches || []);
}

/** Updates a program and replaces its coaches, ordered as given. */
export async function updateProgram(programId: string, data: ProgramInput & { coaches: { name: string; image: string }[] }) {
  const slugs = programSlugs(data);

  if (await repo.findProgramUsingSlugs(slugs, programId)) {
    throw new ServerError("BAD_REQUEST", PROGRAM_NAME_TAKEN);
  }

  const coaches = data.coaches.map((coach, index) => ({ name: coach.name, image: coach.image, order: index }));

  return repo.updateProgramWithCoaches(programId, { ...slugs, ...programFields(data) }, coaches);
}

/** Deletes a program and, by cascade, its weeks, sessions and exercises. Refused once someone enrolled. */
export async function deleteProgram(programId: string) {
  const program = await repo.findProgramWithEnrollmentFlag(programId);

  if (!program) {
    throw new ServerError("NOT_FOUND", "Programul nu a fost găsit.");
  }

  if (program.hasEnrollments) {
    throw new ServerError("BAD_REQUEST", "Programul nu se poate șterge: are utilizatori înscriși. Arhivează-l doar după ce nu mai e nimeni înscris.");
  }

  await repo.deleteProgram(programId);
}

export async function setProgramVisibility(programId: string, visibility: ProgramVisibility) {
  const program = await repo.findProgramWithEnrollmentFlag(programId);

  if (!program) {
    throw new ServerError("NOT_FOUND", "Programul nu a fost găsit.");
  }

  if (visibility === ProgramVisibility.ARCHIVED && program.hasEnrollments) {
    throw new ServerError("BAD_REQUEST", "Programul nu se poate arhiva: are utilizatori înscriși.");
  }

  return repo.updateProgramVisibility(programId, visibility);
}

export async function listPrograms(visibility?: ProgramVisibility) {
  const programs = await repo.findProgramsWithContent(visibility);

  return programs.map((program) => ({
    ...program,
    totalEnrollments: program.enrollments.length,
    totalWeeks: program.weeks.length,
    totalSessions: countProgramSessions(program.weeks),
    totalExercises: program.weeks.reduce(
      (acc, week) => acc + week.sessions.reduce((sessAcc, session) => sessAcc + session.exercises.length, 0),
      0,
    ),
  }));
}

export function getProgramWithFullDetails(id: string) {
  return repo.findProgramWithFullDetails(id);
}

// ---------- Weeks ----------

export interface WeekInput {
  title: string;
  titleEn: string;
  titleEs: string;
  titlePt: string;
  titleRu: string;
  titleZhCn: string;
  description?: string;
  descriptionEn?: string;
  descriptionEs?: string;
  descriptionPt?: string;
  descriptionRu?: string;
  descriptionZhCn?: string;
}

function weekFields(data: WeekInput) {
  return {
    title: data.title,
    titleEn: data.titleEn,
    titleEs: data.titleEs,
    titlePt: data.titlePt,
    titleRu: data.titleRu,
    titleZhCn: data.titleZhCn,
    description: data.description || "",
    descriptionEn: data.descriptionEn || "",
    descriptionEs: data.descriptionEs || "",
    descriptionPt: data.descriptionPt || "",
    descriptionRu: data.descriptionRu || "",
    descriptionZhCn: data.descriptionZhCn || "",
  };
}

export async function addWeek(data: WeekInput & { programId: string; weekNumber: number }) {
  if (await repo.findWeek(data.programId, data.weekNumber)) {
    throw new ServerError("BAD_REQUEST", `Săptămâna ${data.weekNumber} există deja.`);
  }

  return repo.createWeek({ programId: data.programId, weekNumber: data.weekNumber, ...weekFields(data) });
}

export function updateWeek(weekId: string, data: WeekInput) {
  return repo.updateWeek(weekId, weekFields(data));
}

// ---------- Sessions ----------

export interface SessionInput extends LocalizedTexts, repo.ProgramSlugs {
  equipment: ExerciseAttributeValueEnum[];
  estimatedMinutes: number;
  isPremium: boolean;
}

function sessionFields(data: SessionInput) {
  return {
    title: data.title,
    titleEn: data.titleEn,
    titleEs: data.titleEs,
    titlePt: data.titlePt,
    titleRu: data.titleRu,
    titleZhCn: data.titleZhCn,
    slug: data.slug,
    slugEn: data.slugEn,
    slugEs: data.slugEs,
    slugPt: data.slugPt,
    slugRu: data.slugRu,
    slugZhCn: data.slugZhCn,
    description: data.description,
    descriptionEn: data.descriptionEn,
    descriptionEs: data.descriptionEs,
    descriptionPt: data.descriptionPt,
    descriptionRu: data.descriptionRu,
    descriptionZhCn: data.descriptionZhCn,
    equipment: data.equipment,
    estimatedMinutes: data.estimatedMinutes,
    isPremium: data.isPremium,
  };
}

export async function addSession(data: SessionInput & { weekId: string; sessionNumber: number }) {
  if (await repo.findSessionInWeek(data.weekId, data.sessionNumber)) {
    throw new ServerError("BAD_REQUEST", `Sesiunea ${data.sessionNumber} există deja în această săptămână.`);
  }

  return repo.createSession({ weekId: data.weekId, sessionNumber: data.sessionNumber, ...sessionFields(data) });
}

/** Updates a session. A slug another session of the same week already uses gets a "-2", "-3"… suffix. */
export async function updateSession(data: SessionInput & { sessionId: string }) {
  const current = await repo.findSessionWeekId(data.sessionId);

  if (!current) {
    throw new ServerError("NOT_FOUND", "Sesiunea nu a fost găsită.");
  }

  const uniqueSlug = async (baseSlug: string, field: keyof repo.ProgramSlugs) => {
    let slug = baseSlug;
    let counter = 1;

    while (await repo.isSessionSlugTaken(current.weekId, data.sessionId, field, slug)) {
      counter++;
      slug = `${baseSlug}-${counter}`;
    }

    return slug;
  };

  const slugs: repo.ProgramSlugs = {
    slug: await uniqueSlug(data.slug, "slug"),
    slugEn: await uniqueSlug(data.slugEn, "slugEn"),
    slugEs: await uniqueSlug(data.slugEs, "slugEs"),
    slugPt: await uniqueSlug(data.slugPt, "slugPt"),
    slugRu: await uniqueSlug(data.slugRu, "slugRu"),
    slugZhCn: await uniqueSlug(data.slugZhCn, "slugZhCn"),
  };

  return repo.updateSession(data.sessionId, { ...sessionFields(data), ...slugs });
}

// ---------- Session exercises ----------

export interface SuggestedSetInput {
  setIndex: number;
  types: WorkoutSetType[];
  valuesInt?: number[];
  valuesSec?: number[];
  units?: WorkoutSetUnit[];
}

const toSuggestedSet = (set: SuggestedSetInput) => ({
  setIndex: set.setIndex,
  types: set.types,
  valuesInt: set.valuesInt || [],
  valuesSec: set.valuesSec || [],
  units: set.units || [],
});

export async function addExerciseToSession(data: {
  sessionId: string;
  exerciseId: string;
  order: number;
  instructions: string;
  instructionsEn: string;
  suggestedSets: SuggestedSetInput[];
}) {
  if (await repo.findSessionExerciseAt(data.sessionId, data.order)) {
    throw new ServerError("BAD_REQUEST", `Există deja un exercițiu pe poziția ${data.order}.`);
  }

  return repo.createSessionExercise({
    sessionId: data.sessionId,
    exerciseId: data.exerciseId,
    order: data.order,
    instructions: data.instructions,
    instructionsEn: data.instructionsEn,
    // Only French and English instructions are edited; the other languages fall back to English.
    instructionsEs: data.instructionsEn,
    instructionsPt: data.instructionsEn,
    instructionsRu: data.instructionsEn,
    instructionsZhCn: data.instructionsEn,
    suggestedSets: { create: data.suggestedSets.map(toSuggestedSet) },
  });
}

export function replaceExerciseSets(programSessionExerciseId: string, sets: SuggestedSetInput[]) {
  return repo.replaceSuggestedSets(programSessionExerciseId, sets.map(toSuggestedSet));
}

export function searchExercises(search?: string) {
  return repo.searchExercises(search);
}
