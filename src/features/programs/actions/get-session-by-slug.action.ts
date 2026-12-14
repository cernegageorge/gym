"use server";

import { Locale } from "locales/types";

import { getPublishedSessionDetail } from "@/server/programs/program-catalog.service";
import { SessionDetailResponse } from "@/entities/program/types/program.types";

export async function getSessionBySlug(
  programSlug: string,
  sessionSlug: string,
  locale: Locale = "fr",
): Promise<SessionDetailResponse | null> {
  return getPublishedSessionDetail(programSlug, sessionSlug, locale);
}
