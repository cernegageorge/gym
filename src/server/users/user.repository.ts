import { Prisma } from "@prisma/client";

import { prisma } from "@/server/db";

export interface UserProfileFields {
  locale?: string;
  firstName?: string;
  lastName?: string;
  image?: string;
}

export function updateUserProfile(userId: string, data: UserProfileFields) {
  return prisma.user.update({ where: { id: userId }, data });
}

export async function findOnboardingPreferences(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { onboardingPreferences: true },
  });

  return user?.onboardingPreferences ?? null;
}

export function updateOnboardingPreferences(userId: string, preferences: Prisma.InputJsonValue) {
  return prisma.user.update({
    where: { id: userId },
    data: { onboardingPreferences: preferences },
  });
}

/** The user's credential account. Throws when the user has none (Google-only sign-in). */
export function findCredentialAccount(userId: string) {
  return prisma.account.findFirstOrThrow({
    where: { userId },
    select: { password: true, id: true },
  });
}

export function updateAccountPassword(userId: string, accountId: string, hashedPassword: string) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      accounts: {
        update: {
          where: { id: accountId, userId },
          data: { password: hashedPassword },
        },
      },
    },
  });
}
