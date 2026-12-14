import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { getWorkoutSessionSummary } from "@/server/workout-sessions/workout-session.service";
import { httpStatusOf, isServerError } from "@/server/errors";

export async function GET(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const session = await getMobileCompatibleSession(request);
    if (!session?.user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { sessionId } = await params;

    const data = await getWorkoutSessionSummary(sessionId, session.user.id);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (isServerError(error)) {
      return NextResponse.json({ error: error.message }, { status: httpStatusOf(error) });
    }

    console.error("Error fetching workout session summary:", error);
    return NextResponse.json({ error: "Failed to fetch session summary" }, { status: 500 });
  }
}
