import Link from "next/link";
import Image from "next/image";
import { Eye, Edit, Users, Dumbbell } from "lucide-react";

import { romanianText } from "../lib/romanian-text";
import { getProgramLevelLabel } from "../lib/program-options";
import { getPrograms } from "../actions/get-programs.action";
import { VisibilityBadge } from "./visibility-badge";
import { DeleteProgramButton } from "./delete-program-button";

/** Strips tags from an HTML description for the one-line preview. */
const plainText = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export async function ProgramsList() {
  const programs = await getPrograms();

  if (programs.length === 0) {
    return (
      <div className="card bg-base-100 shadow-xl">
        <div className="card-body flex flex-col items-center justify-center py-12">
          <Dumbbell className="h-12 w-12 text-base-content/60 mb-4" />
          <h3 className="text-lg font-semibold mb-2">Niciun program</h3>
          <p className="text-base-content/60 text-center max-w-md">Creează primul program de antrenament.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
      <table className="table table-zebra">
        <thead>
          <tr>
            <th>Program</th>
            <th>Stare</th>
            <th>Durată</th>
            <th>Conținut</th>
            <th>Înscriși</th>
            <th>Acțiuni</th>
          </tr>
        </thead>
        <tbody>
          {programs.map((program) => {
            const title = romanianText({ en: program.titleEn, base: program.title });
            const slug = romanianText({ en: program.slugEn, base: program.slug });
            return (
              <tr key={program.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="avatar">
                      <div className="mask mask-squircle w-12 h-12">
                        <Image alt={title} height={48} src={program.image} width={48} />
                      </div>
                    </div>
                    <div>
                      <div className="font-bold">{title}</div>
                      <div className="text-sm opacity-50 line-clamp-2 max-w-xs">
                        {plainText(romanianText({ en: program.descriptionEn, base: program.description }))}
                      </div>
                      <div className="flex gap-1 mt-1">
                        <div className={`badge badge-xs ${program.isPremium ? "badge-primary" : "badge-secondary"}`}>
                          {program.isPremium ? "Premium" : "Gratuit"}
                        </div>
                        <div className="badge badge-xs badge-outline">{getProgramLevelLabel(program.level)}</div>
                        <div className="badge badge-xs badge-ghost">{program.category}</div>
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <VisibilityBadge currentVisibility={program.visibility} programId={program.id} />
                </td>
                <td>
                  <div className="text-sm whitespace-nowrap">
                    <div className="font-semibold">{program.durationWeeks} săptămâni</div>
                    <div className="text-xs opacity-50">{program.sessionsPerWeek} sesiuni/săpt.</div>
                  </div>
                </td>
                <td>
                  <div className="text-sm whitespace-nowrap">
                    <div>
                      {program.totalWeeks} săpt. · {program.totalSessions} sesiuni
                    </div>
                    <div className="text-xs opacity-50">{program.totalExercises} exerciții</div>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4 opacity-50" />
                    <span className="font-semibold">{program.totalEnrollments}</span>
                  </div>
                </td>
                <td>
                  <div className="flex gap-1">
                    <Link
                      className="btn btn-ghost btn-xs"
                      href={`/programe/${slug}`}
                      target="_blank"
                      title={program.visibility === "PUBLISHED" ? "Vezi pe site" : "Pe site apare doar după publicare"}
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    <Link className="btn btn-ghost btn-xs" href={`/admin/programs/${program.id}/edit`} title="Editează programul">
                      <Edit className="h-4 w-4" />
                    </Link>
                    <DeleteProgramButton programId={program.id} programTitle={title} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
