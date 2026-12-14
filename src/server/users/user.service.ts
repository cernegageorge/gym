import * as repo from "./user.repository";

import type { Prisma } from "@prisma/client";

import { ERROR_MESSAGES } from "@/shared/constants/errors";
import { ServerError } from "@/server/errors";
import { validatePassword } from "@/features/update-password/lib/validate-password";
import { hashStringWithSalt } from "@/features/update-password/lib/hash";
import { env } from "@/env";



/** Updates only the fields that are given; does nothing when none is. */
export async function updateUserProfile(userId: string, fields: repo.UserProfileFields) {
  const data = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as repo.UserProfileFields;

  if (Object.keys(data).length > 0) {
    await repo.updateUserProfile(userId, data);
  }
}

export function getOnboardingPreferences(userId: string) {
  return repo.findOnboardingPreferences(userId);
}

export async function saveOnboardingPreferences(userId: string, preferences: Prisma.InputJsonValue) {
  await repo.updateOnboardingPreferences(userId, preferences);
}

/** Changes the password of the user's credential account, after checking the current one. */
export async function changePassword(userId: string, currentPassword: string, newPassword: string, confirmPassword: string) {
  if (newPassword !== confirmPassword) {
    throw new ServerError("BAD_REQUEST", ERROR_MESSAGES.PASSWORDS_DO_NOT_MATCH);
  }

  const { password, id } = await repo.findCredentialAccount(userId);

  if (hashStringWithSalt(currentPassword, env.BETTER_AUTH_SECRET) !== password) {
    throw new ServerError("BAD_REQUEST", ERROR_MESSAGES.INVALID_CURRENT_PASSWORD);
  }

  if (!validatePassword(newPassword)) {
    throw new ServerError("BAD_REQUEST", ERROR_MESSAGES.INVALID_NEW_PASSWORD);
  }

  return repo.updateAccountPassword(userId, id, hashStringWithSalt(newPassword, env.BETTER_AUTH_SECRET));
}

export async function listUsers(params: {
  page: number;
  limit: number;
  search?: string;
  sortBy: "createdAt" | "email";
  sortOrder: "asc" | "desc";
}) {
  const { page, limit, search, sortBy, sortOrder } = params;
  const { totalCount, users } = await repo.findUsersPage({ search, sortBy, sortOrder, skip: (page - 1) * limit, take: limit });

  return {
    users: users.map((user) => ({ ...user, createdAt: user.createdAt.toISOString() })),
    pagination: {
      total: totalCount,
      pages: Math.ceil(totalCount / limit),
      page,
      limit,
    },
  };
}
