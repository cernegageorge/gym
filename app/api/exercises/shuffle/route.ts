import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { ExerciseAttributeValueEnum } from "@prisma/client";

import { findAlternativeExercise } from "@/server/exercises/exercise.service";

const shuffleExerciseSchema = z.object({
  muscle: z.nativeEnum(ExerciseAttributeValueEnum),
  equipment: z.array(z.nativeEnum(ExerciseAttributeValueEnum)),
  excludeExerciseIds: z.array(z.string()),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const parsed = shuffleExerciseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.format() }, { status: 400 });
    }

    const { muscle, equipment, excludeExerciseIds } = parsed.data;

    let exercise;
    try {
      exercise = await findAlternativeExercise(muscle, equipment, excludeExerciseIds);
    } catch (error) {
      console.error("Error shuffling exercise:", error);
      return NextResponse.json({ error: "SHUFFLE_FAILED", message: "Failed to shuffle exercise" }, { status: 500 });
    }

    if (!exercise) {
      return NextResponse.json({ error: "NO_EXERCISES_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ exercise });
  } catch (error) {
    console.error("Shuffle exercise error:", error);
    return NextResponse.json({ error: "INTERNAL_SERVER_ERROR" }, { status: 500 });
  }
}
