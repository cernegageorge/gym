import { NextRequest, NextResponse } from "next/server";

import { StatisticsErrorResponse } from "@/shared/types/statistics.types";
import { DEFAULT_TIMEFRAME } from "@/shared/constants/statistics";
import { getMobileCompatibleSession } from "@/shared/api/mobile-auth";
import { getOneRepMaxProgression } from "@/server/statistics/exercise-statistics.service";
import { statisticsTimeframeSchema } from "@/server/statistics/exercise-statistics";
import { PremiumService } from "@/modules/premium/lib/premium.service";

export async function GET(request: NextRequest, { params }: { params: Promise<{ exerciseId: string }> }) {
  try {
    const session = await getMobileCompatibleSession(request);
    const user = session?.user;

    if (!user) {
      const errorResponse: StatisticsErrorResponse = {
        error: "UNAUTHORIZED",
        message: "Authentication required",
      };
      return NextResponse.json(errorResponse, { status: 401 });
    }

    const premiumStatus = await PremiumService.checkUserPremiumStatus(user.id);

    if (!premiumStatus.isPremium) {
      const errorResponse: StatisticsErrorResponse = {
        error: "PREMIUM_REQUIRED",
        message: "Exercise statistics is a premium feature",
        isPremium: false,
      };
      return NextResponse.json(errorResponse, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const timeframeParsed = statisticsTimeframeSchema.safeParse(searchParams.get("timeframe") || DEFAULT_TIMEFRAME);

    if (!timeframeParsed.success) {
      const errorResponse: StatisticsErrorResponse = {
        error: "INVALID_PARAMETERS",
        message: "Invalid timeframe parameter",
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    const { exerciseId } = await params;

    const response = await getOneRepMaxProgression(user.id, exerciseId, timeframeParsed.data);

    // Cache disabled while statistics are being checked; was "private, max-age=3600, stale-while-revalidate=86400".
    const headers = new Headers();
    headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    headers.set("Pragma", "no-cache");
    headers.set("Expires", "0");

    return NextResponse.json(response, { headers });
  } catch (error) {
    console.error("Error fetching one-rep max progression:", error);
    const errorResponse: StatisticsErrorResponse = {
      error: "INTERNAL_SERVER_ERROR",
      message: "Failed to fetch one-rep max data",
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}
