import { ExerciseAttributeNameEnum, ExerciseAttributeValueEnum } from "@prisma/client";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/server/db";


const withAttributes = {
  attributes: { include: { attributeName: true, attributeValue: true } },
} as const;

export interface AttributeNameIds {
  primaryMuscle: string;
  secondaryMuscle: string;
  equipment: string;
  type: string;
}

/** Ids of the attribute names the exercise filters use. Null when the database was not seeded with them. */
export async function findAttributeNameIds(): Promise<AttributeNameIds | null> {
  const [primaryMuscle, secondaryMuscle, equipment, type] = await Promise.all([
    prisma.exerciseAttributeName.findUnique({ where: { name: ExerciseAttributeNameEnum.PRIMARY_MUSCLE } }),
    prisma.exerciseAttributeName.findUnique({ where: { name: ExerciseAttributeNameEnum.SECONDARY_MUSCLE } }),
    prisma.exerciseAttributeName.findUnique({ where: { name: ExerciseAttributeNameEnum.EQUIPMENT } }),
    prisma.exerciseAttributeName.findUnique({ where: { name: ExerciseAttributeNameEnum.TYPE } }),
  ]);

  if (!primaryMuscle || !secondaryMuscle || !equipment || !type) {
    return null;
  }

  return { primaryMuscle: primaryMuscle.id, secondaryMuscle: secondaryMuscle.id, equipment: equipment.id, type: type.id };
}

export interface MuscleExerciseFilter {
  /** Attribute name id holding `muscle`: primary or secondary muscle, or the exercise type. */
  muscleAttributeNameId: string;
  muscle: ExerciseAttributeValueEnum;
  equipmentAttributeNameId: string;
  /** One of these is required; null for no equipment filter. */
  equipment: ExerciseAttributeValueEnum[] | null;
  /** Stretching exercises are left out unless this is true. */
  includeStretching?: boolean;
  excludeIds?: string[];
  take?: number;
  orderBy?: Prisma.ExerciseOrderByWithRelationInput;
}

/** Exercises with `muscle` in the given attribute, doable with one of `equipment`. Stretching is left out by default. */
export function findExercisesForMuscle(filter: MuscleExerciseFilter) {
  return prisma.exercise.findMany({
    where: {
      AND: [
        ...(filter.excludeIds ? [{ id: { notIn: filter.excludeIds } }] : []),
        {
          attributes: {
            some: { attributeNameId: filter.muscleAttributeNameId, attributeValue: { value: filter.muscle } },
          },
        },
        ...(filter.equipment
          ? [
              {
                attributes: {
                  some: { attributeNameId: filter.equipmentAttributeNameId, attributeValue: { value: { in: filter.equipment } } },
                },
              },
            ]
          : []),
        ...(filter.includeStretching
          ? []
          : [{ NOT: { attributes: { some: { attributeValue: { value: ExerciseAttributeValueEnum.STRETCHING } } } } }]),
      ],
    },
    include: withAttributes,
    take: filter.take,
    orderBy: filter.orderBy,
  });
}

export type ExerciseWithAttributes = Awaited<ReturnType<typeof findExercisesForMuscle>>[number];

export interface ExerciseCatalogFilter {
  search?: string;
  muscle?: string;
  equipment?: string;
  skip: number;
  take: number;
}

function catalogWhere({ search, muscle, equipment }: ExerciseCatalogFilter): Prisma.ExerciseWhereInput {
  const conditions: Prisma.ExerciseWhereInput[] = [];

  if (search) {
    conditions.push({
      OR: [{ name: { contains: search, mode: "insensitive" } }, { nameEn: { contains: search, mode: "insensitive" } },
        { nameRo: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  // An exercise must have every attribute asked for.
  if (muscle) {
    conditions.push({
      attributes: { some: { attributeName: { name: "PRIMARY_MUSCLE" }, attributeValue: { value: muscle as ExerciseAttributeValueEnum } } },
    });
  }

  if (equipment) {
    conditions.push({
      attributes: { some: { attributeName: { name: "EQUIPMENT" }, attributeValue: { value: equipment as ExerciseAttributeValueEnum } } },
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

/** One page of the exercise catalog, sorted by name, with the total count of matching exercises. */
export async function findExerciseCatalogPage(filter: ExerciseCatalogFilter) {
  const where = catalogWhere(filter);

  const [totalCount, exercises] = await Promise.all([
    prisma.exercise.count({ where }),
    prisma.exercise.findMany({
      where,
      select: {
        id: true,
        name: true,
        nameEn: true,
        nameRo: true,
        description: true,
        descriptionEn: true,
        descriptionRo: true,
        fullVideoUrl: true,
        source: true,
        sourceUrl: true,
        license: true,
        licenseAuthor: true,
        imageLicense: true,
        imageAuthor: true,
        videoLicense: true,
        videoAuthor: true,
        videoSourceUrl: true,
        fullVideoImageUrl: true,
        attributes: {
          select: {
            id: true,
            attributeName: { select: { name: true } },
            attributeValue: { select: { value: true } },
          },
        },
      },
      orderBy: { name: "asc" },
      skip: filter.skip,
      take: filter.take,
    }),
  ]);

  return { totalCount, exercises };
}

// ---------- Favorites ----------

export function findFavoriteExercises(userId: string) {
  return prisma.userFavoriteExercise.findMany({
    where: { userId },
    select: { exerciseId: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

/** Replaces the user's favorites with `exerciseIds`, in one transaction. */
export function replaceFavoriteExercises(userId: string, exerciseIds: string[]) {
  return prisma.$transaction(async (tx) => {
    await tx.userFavoriteExercise.deleteMany({ where: { userId } });

    if (exerciseIds.length > 0) {
      await tx.userFavoriteExercise.createMany({
        data: exerciseIds.map((exerciseId) => ({ userId, exerciseId })),
      });
    }
  });
}
