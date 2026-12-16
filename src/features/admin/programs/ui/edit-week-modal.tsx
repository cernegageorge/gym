"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import { descriptionInAllLanguages, romanianText, titleInAllLanguages } from "../lib/romanian-text";
import { updateWeek } from "../actions/update-week.action";

interface EditWeekModalProps {
  week: {
    id: string;
    weekNumber: number;
    title: string;
    titleEn: string;
    description: string;
    descriptionEn: string;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditWeekModal({ week, open, onOpenChange }: EditWeekModalProps) {
  const router = useRouter();
  const [title, setTitle] = useState(romanianText({ en: week.titleEn, base: week.title }));
  const [description, setDescription] = useState(romanianText({ en: week.descriptionEn, base: week.description }));
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateWeek(week.id, { ...titleInAllLanguages(title), ...descriptionInAllLanguages(description) });
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error("Error saving week:", error);
      alert(error instanceof Error ? error.message : "Săptămâna nu a putut fi salvată");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <div className="modal modal-open modal-middle !mt-0">
      <div className="modal-box max-w-4xl overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-lg">Editează săptămâna {week.weekNumber}</h3>
          <button className="btn btn-sm btn-circle btn-ghost" onClick={handleClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="label">
                <span className="label-text">Titlu</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titlul săptămânii"
                required
                type="text"
                value={title}
              />
            </div>
            <div>
              <label className="label">
                <span className="label-text">Descriere</span>
              </label>
              <textarea
                className="textarea textarea-bordered w-full h-24"
                disabled={isSaving}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descrierea acestei săptămâni..."
                value={description}
              />
            </div>
          </div>

          <div className="modal-action">
            <button className="btn btn-ghost" disabled={isSaving} onClick={handleClose} type="button">
              Anulează
            </button>
            <button className="btn btn-primary" disabled={isSaving} type="submit">
              {isSaving ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Se salvează...
                </>
              ) : (
                "Salvează"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
