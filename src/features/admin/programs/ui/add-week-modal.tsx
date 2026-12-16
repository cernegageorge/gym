"use client";

import { useState } from "react";
import { X } from "lucide-react";

import { descriptionInAllLanguages, titleInAllLanguages } from "../lib/romanian-text";
import { addWeekToProgram } from "../actions/add-week.action";

interface AddWeekModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  programId: string;
  nextWeekNumber: number;
}

export function AddWeekModal({ open, onOpenChange, programId, nextWeekNumber }: AddWeekModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [title, setTitle] = useState(`Săptămâna ${nextWeekNumber}`);
  const [description, setDescription] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await addWeekToProgram({
        programId,
        weekNumber: nextWeekNumber,
        ...titleInAllLanguages(title),
        ...descriptionInAllLanguages(description),
      });

      onOpenChange(false);
      window.location.reload(); // Refresh to show new week
    } catch (error) {
      console.error("Error adding week:", error);
      alert("Săptămâna nu a putut fi adăugată");
    } finally {
      setIsLoading(false);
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
          <h3 className="font-bold text-lg">Adaugă o săptămână</h3>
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
                disabled={isLoading}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Săptămâna ${nextWeekNumber}`}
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
                disabled={isLoading}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descrierea acestei săptămâni..."
                value={description}
              />
            </div>
          </div>

          <div className="modal-action">
            <button className="btn btn-ghost" disabled={isLoading} onClick={handleClose} type="button">
              Anulează
            </button>
            <button className="btn btn-primary" disabled={isLoading} type="submit">
              {isLoading ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Se adaugă...
                </>
              ) : (
                "Adaugă săptămâna"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
