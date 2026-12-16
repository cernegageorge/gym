import { ExerciseAttributeValueEnum } from "@prisma/client";

/**
 * Exercise categories offered as buttons next to the muscle figure in the session builder: they are not
 * muscles you can point at. They are picked like a muscle and travel in the same `muscles` list.
 */
export const SPECIAL_CATEGORIES = [
  ExerciseAttributeValueEnum.BREATHING,
  ExerciseAttributeValueEnum.PELVIC_FLOOR,
  ExerciseAttributeValueEnum.STRETCHING,
] as const;

export type SpecialCategory = (typeof SPECIAL_CATEGORIES)[number];

export function isSpecialCategory(value: ExerciseAttributeValueEnum): value is SpecialCategory {
  return (SPECIAL_CATEGORIES as readonly ExerciseAttributeValueEnum[]).includes(value);
}
