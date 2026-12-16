"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";

import { banUserAction, setUserRoleAction, unbanUserAction } from "../actions/manage-user.action";

interface UserAdminActionsProps {
  userId: string;
  role: UserRole | null;
  banned: boolean;
  isSelf: boolean;
}

export function UserAdminActions({ userId, role, banned, isSelf }: UserAdminActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  if (isSelf) {
    return <p className="text-sm text-gray-500">Acesta e contul tău: rolul și blocarea nu se pot schimba de aici.</p>;
  }

  const run = (action: () => Promise<{ error?: string }>, confirmText: string) => {
    if (!window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
      else router.refresh();
    });
  };

  const isAdmin = role === UserRole.admin;

  return (
    <div className="space-y-4 text-sm">
      <div>
        <div className="mb-1 font-medium">Rol: {isAdmin ? "administrator" : "utilizator"}</div>
        <button
          className="btn btn-sm"
          disabled={pending}
          onClick={() =>
            run(
              () => setUserRoleAction(userId, isAdmin ? UserRole.user : UserRole.admin),
              isAdmin ? "Îi iei drepturile de administrator?" : "Îi dai drepturi de administrator? Va avea acces la tot panoul.",
            )
          }
          type="button"
        >
          {isAdmin ? "Fă-l utilizator obișnuit" : "Fă-l administrator"}
        </button>
      </div>

      <div>
        <div className="mb-1 font-medium">Cont: {banned ? "blocat" : "activ"}</div>
        {banned ? (
          <button
            className="btn btn-sm"
            disabled={pending}
            onClick={() => run(() => unbanUserAction(userId), "Deblochezi contul? Utilizatorul se va putea conecta din nou.")}
            type="button"
          >
            Deblochează contul
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <input
              className="input input-sm input-bordered min-w-0 flex-1"
              maxLength={200}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Motivul (opțional, îl vede doar adminul)"
              value={reason}
            />
            <button
              className="btn btn-sm btn-error"
              disabled={pending}
              onClick={() => run(() => banUserAction(userId, reason), "Blochezi contul? Utilizatorul e deconectat și nu se mai poate conecta.")}
              type="button"
            >
              Blochează contul
            </button>
          </div>
        )}
      </div>

      {pending && <p className="text-gray-500">Se salvează…</p>}
      {error && <p className="text-red-600">{error}</p>}
    </div>
  );
}
