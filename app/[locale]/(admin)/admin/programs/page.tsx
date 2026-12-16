import { Suspense } from "react";

import { PageHeader } from "@/features/admin/shared/ui/admin-ui";
import { ProgramsList } from "@/features/admin/programs/ui/programs-list";
import { CreateProgramButton } from "@/features/admin/programs/ui/create-program-button";

export const dynamic = "force-dynamic";

export default function AdminPrograms() {
  return (
    <div className="space-y-6">
      <PageHeader
        actions={<CreateProgramButton />}
        description="Creează, editează și publică programe. Un program apare pe site doar când starea lui e „Publicat”."
        title="Programe"
      />

      <Suspense fallback={<div className="text-sm text-gray-500">Se încarcă programele…</div>}>
        <ProgramsList />
      </Suspense>
    </div>
  );
}
