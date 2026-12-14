"use server";

import { z } from "zod";
import { Prisma, UserRole } from "@prisma/client";

import { authenticatedActionClient, ActionError } from "@/shared/api/safe-actions";
import { listUsers } from "@/server/users/user.service";

const getUsersSchema = z.object({
  page: z.number().default(1),
  limit: z.number().default(10),
  search: z.string().optional(),
  sortBy: z.enum(["createdAt", "email"]).optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const getUsersAction = authenticatedActionClient.schema(getUsersSchema).action(async ({ parsedInput, ctx }) => {
  try {
    const { user: authUser } = ctx;

    if (!authUser || authUser.role !== UserRole.admin) {
      throw new ActionError("Access denied. Admin role required.");
    }

    const { page, limit, search, sortBy, sortOrder } = parsedInput;

    // Validate input parameters
    if (page < 1) {
      throw new ActionError("Page number must be positive");
    }

    if (limit < 1 || limit > 100) {
      throw new ActionError("Limit must be between 1 and 100");
    }

    return await listUsers({ page, limit, search, sortBy, sortOrder });
  } catch (error) {
    console.error("Error in getUsersAction:", error);

    if (error instanceof ActionError) {
      throw error;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      throw new ActionError(`Database error: ${error.code}`);
    }

    if (error instanceof Prisma.PrismaClientUnknownRequestError) {
      throw new ActionError("Database connection error");
    }

    throw new ActionError("Failed to fetch users");
  }
});
