"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { setupAnalytics } from "@/shared/lib/analytics/server";
import { LogEvents } from "@/shared/lib/analytics/events";
import { enrollUserInProgram } from "@/server/programs/program-enrollment.service";
import { auth } from "@/features/auth/lib/better-auth";
import { env } from "@/env";

export async function enrollInProgram(programId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  const userId = session.user?.id;

  if (!userId) {
    throw new Error("User not found");
  }

  const { enrollment, isNew, programSlug } = await enrollUserInProgram(userId, programId);

  if (!isNew) {
    return { enrollment, isNew };
  }

  revalidatePath(`/programs/${programSlug}`);

  if (env.NEXT_PUBLIC_OPENPANEL_CLIENT_ID) {
    const analytics = await setupAnalytics({
      userId,
      fullName: `${session.user?.firstName} ${session.user?.lastName}`,
      email: session.user?.email,
    });

    analytics.track({
      event: LogEvents.EnrolledInProgram.name,
      channel: LogEvents.EnrolledInProgram.channel,
      properties: { programId },
    });
  }

  return { enrollment, isNew };
}
