import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { saveWorkoutSessionFeedback } from "@/server/workout-sessions/workout-session.service";
import { httpStatusOf, isServerError } from "@/server/errors";

// Validation schema for feedback
const feedbackSchema = z.object({
  feedbackEmoji: z.enum(["😃", "🙂", "😐", "🙁", "😢"]).optional(),
  feedbackText: z.string().max(200).optional(),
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
    const parsed = feedbackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.format() }, { status: 400 });
    }

    const { feedbackEmoji, feedbackText } = parsed.data;

    // Await params
    const { sessionId } = await params;

    const { feedbackText: savedText } = await saveWorkoutSessionFeedback(sessionId, session.user.id, feedbackText);

    return NextResponse.json({
      success: true,
      data: {
        feedbackEmoji: feedbackEmoji || null,
        feedbackText: savedText,
      },
    });
  } catch (error) {
    if (isServerError(error)) {
      return NextResponse.json({ error: error.message }, { status: httpStatusOf(error) });
    }

    console.error("Error updating workout session feedback:", error);
    return NextResponse.json({ error: "Failed to update feedback" }, { status: 500 });
  }
}
