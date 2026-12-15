import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

import { searchFoods } from "@/server/nutrition/food-catalog";

const searchSchema = z.object({
  q: z.string().trim().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// Public: the food catalog (CIQUAL 2020, CC-BY 4.0) needs no account.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = searchSchema.safeParse({ q: searchParams.get("q") ?? "", limit: searchParams.get("limit") ?? undefined });
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_PARAMETERS", message: "Invalid query parameters" }, { status: 400 });
  }

  return NextResponse.json(
    { foods: searchFoods(parsed.data.q, parsed.data.limit) },
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
