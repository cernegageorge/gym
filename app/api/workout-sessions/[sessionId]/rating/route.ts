import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { rateWorkoutSession } from "@/server/workout-sessions/workout-session.service";
import { httpStatusOf, isServerError } from "@/server/errors";

// Validation schema for rating
const ratingSchema = z.object({
  rating: z.number().int().min(1).max(5),
  ratingComment: z.string().optional(),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    // Check authentication
    const session = await getMobileCompatibleSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Parse and validate request body
    const body = await request.json();
    const parsed = ratingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.format() }, { status: 400 });
    }

    const { rating, ratingComment } = parsed.data;

    // Await params
    const { sessionId } = await params;

    const data = await rateWorkoutSession(sessionId, session.user.id, rating, ratingComment);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (isServerError(error)) {
      return NextResponse.json({ error: error.message }, { status: httpStatusOf(error) });
    }

    console.error("Error updating workout session rating:", error);
    return NextResponse.json({ error: "Failed to update rating" }, { status: 500 });
  }
}
