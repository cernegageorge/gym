import { NextResponse } from "next/server";

import { getPublicPrograms } from "@/server/programs/program-catalog.service";

export async function GET() {
  try {
    const programs = await getPublicPrograms();
    return NextResponse.json(programs);
  } catch (error) {
    console.error("Error fetching programs:", error);
    return NextResponse.json({ error: "Failed to fetch programs" }, { status: 500 });
  }
}
