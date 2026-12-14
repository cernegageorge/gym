import { NextRequest, NextResponse } from "next/server";

import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { getProgramProgressBySlug } from "@/server/programs/program-enrollment.service";
import { isServerError } from "@/server/errors";

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const session = await getMobileCompatibleSession(request);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await params;

    // null when the user is not enrolled.
    const progress = await getProgramProgressBySlug(session.user.id, slug);

    return NextResponse.json(progress);
  } catch (error) {
    if (isServerError(error) && error.code === "NOT_FOUND") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    console.error("Error fetching program progress:", error);
    return NextResponse.json({ error: "Failed to fetch program progress" }, { status: 500 });
  }
}
