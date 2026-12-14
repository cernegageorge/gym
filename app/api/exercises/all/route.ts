import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

import { getExerciseCatalogPage } from "@/server/exercises/exercise.service";

const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  muscle: z.string().optional(),
  equipment: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    // Public: the exercise catalog needs no account.
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const params = {
      page: searchParams.get("page") || "1",
      limit: searchParams.get("limit") || "20",
      search: searchParams.get("search") || undefined,
      muscle: searchParams.get("muscle") || undefined,
      equipment: searchParams.get("equipment") || undefined,
    };

    const parsed = paginationSchema.safeParse(params);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "INVALID_PARAMETERS",
          message: "Invalid query parameters",
          details: parsed.error.format(),
        },
        { status: 400 },
      );
    }

    const response = await getExerciseCatalogPage(parsed.data);

    // Add cache headers - 5 minutes cache
    const headers = new Headers();
    headers.set("Cache-Control", "public, max-age=300, stale-while-revalidate=600");

    return NextResponse.json(response, { headers });
  } catch (error) {
    console.error("Error fetching exercises:", error);
    return NextResponse.json(
      {
        error: "INTERNAL_SERVER_ERROR",
        message: "Failed to fetch exercises",
      },
      { status: 500 },
    );
  }
}
