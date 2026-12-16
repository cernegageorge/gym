import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";

import { listUsersForExport } from "@/server/admin/admin-users.repository";
import { auth } from "@/features/auth/lib/better-auth";

/** Quotes a CSV field; a leading = + - @ is prefixed so spreadsheets don't run it as a formula. */
function csvField(value: unknown) {
  let text = value == null ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, "\"\"")}"`;
}

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (session?.user?.role !== UserRole.admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const search = request.nextUrl.searchParams.get("q") ?? undefined;
  const roleParam = request.nextUrl.searchParams.get("role");
  const role = roleParam === UserRole.admin || roleParam === UserRole.user ? roleParam : undefined;

  const users = await listUsersForExport({ search, role });
  const header = ["id", "nume", "email", "email_confirmat", "rol", "blocat", "cont_creat", "conectare", "antrenamente", "ultimul_antrenament", "programe"];
  const rows = users.map((user) => [
    user.id,
    user.name,
    user.email,
    user.emailVerified ? "da" : "nu",
    user.role ?? "user",
    user.banned ? "da" : "nu",
    user.createdAt,
    [...new Set(user.accounts.map((account) => account.providerId))].join(" "),
    user._count.WorkoutSession,
    user.lastWorkoutAt,
    user._count.programEnrollments,
  ]);

  // BOM so Excel opens the Romanian characters correctly.
  const csv = "﻿" + [header, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="utilizatori-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
