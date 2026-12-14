import { prisma } from "@/server/db";

export function createFeedback(data: { message: string; review: number; userId?: string; email?: string }) {
  return prisma.feedbacks.create({ data });
}
