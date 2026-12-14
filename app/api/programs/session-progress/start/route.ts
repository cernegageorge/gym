import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { startProgramSession } from "@/server/programs/program-enrollment.service";
import { httpStatusOf, isServerError } from "@/server/errors";

export async function POST(request: NextRequest) {
  try {
    const session = await getMobileCompatibleSession(request);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { enrollmentId, sessionId } = body;

    if (!enrollmentId || !sessionId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { programSlug: _programSlug, ...result } = await startProgramSession(session.user.id, enrollmentId, sessionId);

    return NextResponse.json(result);
  } catch (error) {
    if (isServerError(error)) {
      return NextResponse.json({ error: error.message }, { status: httpStatusOf(error) });
    }

    console.error("Error starting session progress:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
