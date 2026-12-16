import { NextResponse } from "next/server";

import { lookupBarcode } from "@/server/nutrition/barcode-lookup";

// Public: looking a product up needs no account. Saving it to "my products" goes through a server action.
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  if (!/^\d{8,14}$/.test(code)) {
    return NextResponse.json({ error: "INVALID_BARCODE" }, { status: 400 });
  }

  try {
    const product = await lookupBarcode(code);

    return NextResponse.json(
      { product },
      { headers: { "Cache-Control": product ? "public, max-age=3600, s-maxage=86400" : "public, max-age=300, s-maxage=3600" } },
    );
  } catch (error) {
    console.error("Barcode lookup failed:", error);
    return NextResponse.json({ error: "LOOKUP_FAILED" }, { status: 502 });
  }
}
