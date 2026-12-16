import { ExerciseAttributeNameEnum, ExerciseAttributeValueEnum, Prisma } from "@prisma/client";

import { prisma } from "@/server/db";

export type ExerciseMediaFilter = "any" | "video" | "image" | "none";

export interface AdminExerciseQuery {
  search?: string;
  muscle?: ExerciseAttributeValueEnum;
  equipment?: ExerciseAttributeValueEnum;
  /** "fedb" stands for free-exercise-db, whose exercises have no source. */
  source?: string;
  media: ExerciseMediaFilter;
  page: number;
  pageSize: number;
}

const hasAttribute = (name: ExerciseAttributeNameEnum, value: ExerciseAttributeValueEnum): Prisma.ExerciseWhereInput => ({
  attributes: { some: { attributeName: { name }, attributeValue: { value } } },
});

const MEDIA_WHERE: Record<ExerciseMediaFilter, Prisma.ExerciseWhereInput> = {
  any: {},
  video: { fullVideoUrl: { not: null } },
  image: { fullVideoUrl: null, fullVideoImageUrl: { not: null } },
  none: { fullVideoUrl: null, fullVideoImageUrl: null },
};

function whereFor(query: AdminExerciseQuery): Prisma.ExerciseWhereInput {
  const term = query.search?.trim();
  const and: Prisma.ExerciseWhereInput[] = [MEDIA_WHERE[query.media]];

  if (term) {
    and.push({
      OR: [
        { nameRo: { contains: term, mode: "insensitive" } },
        { name: { contains: term, mode: "insensitive" } },
        { slugEn: { contains: term, mode: "insensitive" } },
      ],
    });
  }
  if (query.muscle) {
    and.push({
      OR: [
        hasAttribute(ExerciseAttributeNameEnum.PRIMARY_MUSCLE, query.muscle),
        hasAttribute(ExerciseAttributeNameEnum.SECONDARY_MUSCLE, query.muscle),
      ],
    });
  }
  if (query.equipment) and.push(hasAttribute(ExerciseAttributeNameEnum.EQUIPMENT, query.equipment));
  if (query.source) and.push({ source: query.source === "fedb" ? null : query.source });

  return { AND: and };
}

/** One page of exercises with their attributes and how often they were done in workouts. */
export async function listExercises(query: AdminExerciseQuery) {
  const where = whereFor(query);
  const [total, exercises] = await Promise.all([
    prisma.exercise.count({ where }),
    prisma.exercise.findMany({
      where,
      select: {
        id: true,
        nameRo: true,
        name: true,
        slugEn: true,
        source: true,
        fullVideoUrl: true,
        fullVideoImageUrl: true,
        attributes: { select: { attributeName: { select: { name: true } }, attributeValue: { select: { value: true } } } },
        _count: { select: { WorkoutSessionExercise: true, ProgramSessionExercise: true, favoritesByUsers: true } },
      },
      orderBy: [{ nameRo: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  return { total, exercises };
}

/** Exercise totals by source and by media. */
export async function getExerciseTotals() {
  const [bySource, withVideo, withImageOnly, withoutMedia] = await Promise.all([
    prisma.exercise.groupBy({ by: ["source"], _count: true }),
    prisma.exercise.count({ where: MEDIA_WHERE.video }),
    prisma.exercise.count({ where: MEDIA_WHERE.image }),
    prisma.exercise.count({ where: MEDIA_WHERE.none }),
  ]);

  return {
    bySource: bySource.map((row) => ({ source: row.source ?? "fedb", count: row._count })),
    withVideo,
    withImageOnly,
    withoutMedia,
  };
}
