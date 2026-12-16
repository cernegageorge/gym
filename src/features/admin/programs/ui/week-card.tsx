"use client";

import { useState } from "react";
import { Plus, Clock, ChevronDown, ChevronRight, Edit } from "lucide-react";

import { WeekWithSessions } from "../types/program.types";
import { romanianText } from "../lib/romanian-text";
import { SessionCard } from "./session-card";
import { EditWeekModal } from "./edit-week-modal";
import { AddSessionModal } from "./add-session-modal";

interface WeekCardProps {
  week: WeekWithSessions;
}

export function WeekCard({ week }: WeekCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isAddSessionModalOpen, setIsAddSessionModalOpen] = useState(false);
  const [isEditWeekModalOpen, setIsEditWeekModalOpen] = useState(false);

  return (
    <div className="card bg-base-100 shadow-xl">
      {/* Antet, cu butoanele separate de zona care se desface */}
      <div className="card-body">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="btn btn-ghost btn-sm p-1" onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            <div>
              <h3 className="text-lg font-bold">
                Săptămâna {week.weekNumber}: {romanianText({ en: week.titleEn, base: week.title })}
              </h3>
              <p className="text-sm text-base-content/60 mt-1">{romanianText({ en: week.descriptionEn, base: week.description })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="badge badge-outline">
              {week.sessions.length} {week.sessions.length === 1 ? "sesiune" : "sesiuni"}
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => setIsEditWeekModalOpen(true)} title="Editează săptămâna">
              <Edit className="h-4 w-4" />
            </button>
            <button className="btn btn-sm btn-primary" onClick={() => setIsAddSessionModalOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Sesiune
            </button>
          </div>
        </div>
      </div>

      {/* Conținutul care se desface */}
      {isExpanded && (
        <div className="card-body pt-0">
          <div className="divider my-2"></div>
          {week.sessions.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed border-base-300 rounded-lg">
              <Clock className="h-8 w-8 text-base-content/60 mx-auto mb-2" />
              <p className="text-base-content/60 mb-3">Nicio sesiune în această săptămână</p>
              <button className="btn btn-sm btn-primary" onClick={() => setIsAddSessionModalOpen(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Adaugă prima sesiune
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {week.sessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          )}
        </div>
      )}

      <AddSessionModal
        nextSessionNumber={week.sessions.length + 1}
        onOpenChange={setIsAddSessionModalOpen}
        open={isAddSessionModalOpen}
        weekId={week.id}
      />

      <EditWeekModal onOpenChange={setIsEditWeekModalOpen} open={isEditWeekModalOpen} week={week} />
    </div>
  );
}
