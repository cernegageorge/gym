import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { enrollUserInProgramBySlug, getEnrollmentBySlug } from "@/server/programs/program-enrollment.service";
import { isServerError } from "@/server/errors";

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;

    const session = await getMobileCompatibleSession(req);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const result = await enrollUserInProgramBySlug(session.user.id, slug);

    return NextResponse.json(result);
  } catch (error) {
    if (isServerError(error) && error.code === "NOT_FOUND") {
      return NextResponse.json({ error: error.message, code: "NOT_FOUND" }, { status: 404 });
    }

    console.error("Error enrolling in program:", error);
    return NextResponse.json({ error: "Failed to enroll in program", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const session = await getMobileCompatibleSession(req);

    const { slug } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized", code: "UNAUTHORIZED" }, { status: 401 });
    }

    const enrollment = await getEnrollmentBySlug(session.user.id, slug);

    return NextResponse.json({
      isEnrolled: !!enrollment,
      enrollment,
    });
  } catch (error) {
    if (isServerError(error) && error.code === "NOT_FOUND") {
      return NextResponse.json({ error: error.message, code: "NOT_FOUND" }, { status: 404 });
    }

    console.error("Error checking enrollment status:", error);
    return NextResponse.json({ error: "Failed to check enrollment status", code: "INTERNAL_ERROR" }, { status: 500 });
  }
}
