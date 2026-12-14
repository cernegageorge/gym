"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "../lib/require-admin";

import { createProgram as createDraftProgram, type ProgramInput } from "@/server/programs/program-admin.service";

interface CreateProgramData extends ProgramInput {
  coaches?: Array<{
    name: string;
    image: string;
    order: number;
  }>;
}

export async function createProgram(data: CreateProgramData) {
  await requireAdmin();

  const program = await createDraftProgram(data);

  revalidatePath("/admin/programs");

  return program;
}
