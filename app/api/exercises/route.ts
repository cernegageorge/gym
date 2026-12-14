import { NextRequest, NextResponse } from "next/server";

import { generateExercisesForMuscles } from "@/server/exercises/exercise.service";
import { getExercisesSchema } from "@/features/workout-builder/schema/get-exercises.schema";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const params = {
      equipment: searchParams.get("equipment")?.split(",").filter(Boolean) || [],
      muscles: searchParams.get("muscles")?.split(",").filter(Boolean) || [],
      limit: searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 3,
    };

    const parsed = getExercisesSchema.safeParse(params);
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.format() }, { status: 400 });
    }

    const { equipment, muscles, limit } = parsed.data;
    const exercisesByMuscle = await generateExercisesForMuscles(equipment, muscles, limit);

    if (exercisesByMuscle.length === 0) {
      return NextResponse.json({ error: "NO_EXERCISES_FOUND" }, { status: 404 });
    }

    return NextResponse.json(exercisesByMuscle);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "INTERNAL_SERVER_ERROR" }, { status: 500 });
  }
}
