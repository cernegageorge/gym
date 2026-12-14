import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { completeProgramSession } from "@/server/programs/program-enrollment.service";
import { httpStatusOf, isServerError } from "@/server/errors";

export async function POST(request: NextRequest, { params }: { params: Promise<{ progressId: string }> }) {
  try {
    const session = await getMobileCompatibleSession(request);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { progressId } = await params;
    const body = await request.json();
    const { workoutSessionId } = body;

    if (!workoutSessionId) {
      return NextResponse.json({ error: "Missing workout session ID" }, { status: 400 });
    }

    const { programSlug: _programSlug, ...result } = await completeProgramSession(session.user.id, progressId, workoutSessionId);

    return NextResponse.json(result);
  } catch (error) {
    if (isServerError(error)) {
      return NextResponse.json({ error: error.message }, { status: httpStatusOf(error) });
    }

    console.error("Error completing session progress:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
