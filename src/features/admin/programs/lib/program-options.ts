import { ExerciseAttributeValueEnum, ProgramLevel } from "@prisma/client";

import { EQUIPMENT_CONFIG } from "@/features/workout-builder/model/equipment-config";

export const PROGRAM_EQUIPMENT_VALUES: ExerciseAttributeValueEnum[] = [
  ...EQUIPMENT_CONFIG.map((item) => item.value),
  ExerciseAttributeValueEnum.MACHINE,
];

export const PROGRAM_TYPE_VALUES: ExerciseAttributeValueEnum[] = [
  ExerciseAttributeValueEnum.STRENGTH,
  ExerciseAttributeValueEnum.CARDIO,
  ExerciseAttributeValueEnum.BODYWEIGHT,
  ExerciseAttributeValueEnum.STRETCHING,
  ExerciseAttributeValueEnum.CALISTHENIC,
];

export const PROGRAM_LEVELS: { value: ProgramLevel; label: string }[] = [
  { value: ProgramLevel.BEGINNER, label: "Începător" },
  { value: ProgramLevel.INTERMEDIATE, label: "Intermediar" },
  { value: ProgramLevel.ADVANCED, label: "Avansat" },
  { value: ProgramLevel.EXPERT, label: "Expert" },
];

export function getProgramLevelLabel(level: ProgramLevel): string {
  return PROGRAM_LEVELS.find((item) => item.value === level)?.label ?? level;
}
