"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Plus, Trash2 } from "lucide-react";
import { useI18n } from "locales/client";
import { ProgramLevel, ExerciseAttributeValueEnum } from "@prisma/client";

import { descriptionInAllLanguages, romanianText, titleInAllLanguages } from "../lib/romanian-text";
import { PROGRAM_EQUIPMENT_VALUES, PROGRAM_LEVELS, PROGRAM_TYPE_VALUES } from "../lib/program-options";
import { updateProgram } from "../actions/update-program.action";

import { getAttributeValueLabel } from "@/shared/lib/attribute-value-translation";

interface EditProgramModalProps {
  program: {
    id: string;
    title: string;
    titleEn: string;
    description: string;
    descriptionEn: string;
    category: string;
    image: string;
    level: ProgramLevel;
    type: ExerciseAttributeValueEnum;
    durationWeeks: number;
    sessionsPerWeek: number;
    sessionDurationMin: number;
    equipment: ExerciseAttributeValueEnum[];
    isPremium: boolean;
    coaches: Array<{
      id: string;
      name: string;
      image: string;
      order: number;
    }>;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditProgramModal({ program, open, onOpenChange }: EditProgramModalProps) {
  const router = useRouter();
  const t = useI18n();
  const [formData, setFormData] = useState({
    title: romanianText({ en: program.titleEn, base: program.title }),
    description: romanianText({ en: program.descriptionEn, base: program.description }),
    category: program.category,
    image: program.image,
    level: program.level,
    type: program.type,
    durationWeeks: program.durationWeeks,
    sessionsPerWeek: program.sessionsPerWeek,
    sessionDurationMin: program.sessionDurationMin,
    equipment: program.equipment,
    isPremium: program.isPremium,
    coaches: program.coaches,
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateProgram(program.id, {
        ...formData,
        ...titleInAllLanguages(formData.title),
        ...descriptionInAllLanguages(formData.description),
      });
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      console.error("Error saving program:", error);
      alert(error instanceof Error ? error.message : "Programul nu a putut fi salvat");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const handleEquipmentChange = (equipment: ExerciseAttributeValueEnum) => {
    const newEquipment = formData.equipment.includes(equipment)
      ? formData.equipment.filter((e) => e !== equipment)
      : [...formData.equipment, equipment];
    setFormData({ ...formData, equipment: newEquipment });
  };

  const addCoach = () => {
    const newCoaches = [...formData.coaches, { id: `new-${Date.now()}`, name: "", image: "", order: formData.coaches.length }];
    setFormData({ ...formData, coaches: newCoaches });
  };

  const removeCoach = (index: number) => {
    const newCoaches = formData.coaches.filter((_, i) => i !== index);
    setFormData({ ...formData, coaches: newCoaches });
  };

  const updateCoach = (index: number, field: string, value: string) => {
    const newCoaches = [...formData.coaches];
    newCoaches[index] = { ...newCoaches[index], [field]: value };
    setFormData({ ...formData, coaches: newCoaches });
  };

  if (!open) return null;

  return (
    <div className="modal modal-open modal-middle !mt-0">
      <div className="modal-box max-w-4xl overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-lg">Editează programul</h3>
          <button className="btn btn-sm btn-circle btn-ghost" onClick={handleClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="label">
                <span className="label-text">Titlu</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                type="text"
                value={formData.title}
              />
            </div>
            <div>
              <label className="label">
                <span className="label-text">Descriere</span>
              </label>
              <textarea
                className="textarea textarea-bordered w-full h-24"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                value={formData.description}
              />
            </div>
          </div>

          {/* Imagine */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">
                <span className="label-text">Adresa imaginii</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                type="url"
                value={formData.image}
              />
            </div>
          </div>

          {/* Date generale */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">
                <span className="label-text">Categorie</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                type="text"
                value={formData.category}
              />
            </div>
            <div>
              <label className="label">
                <span className="label-text">Nivel</span>
              </label>
              <select
                className="select select-bordered w-full"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, level: e.target.value as ProgramLevel })}
                value={formData.level}
              >
                {PROGRAM_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">
                <span className="label-text">Type</span>
              </label>
              <select
                className="select select-bordered w-full"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as ExerciseAttributeValueEnum })}
                value={formData.type}
              >
                {PROGRAM_TYPE_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {getAttributeValueLabel(value, t)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Setările programului */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">
                <span className="label-text">Durată (săptămâni)</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                min={1}
                onChange={(e) => setFormData({ ...formData, durationWeeks: parseInt(e.target.value) || 0 })}
                type="number"
                value={formData.durationWeeks}
              />
            </div>
            <div>
              <label className="label">
                <span className="label-text">Sesiuni/săptămână</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                min={1}
                onChange={(e) => setFormData({ ...formData, sessionsPerWeek: parseInt(e.target.value) || 0 })}
                type="number"
                value={formData.sessionsPerWeek}
              />
            </div>
            <div>
              <label className="label">
                <span className="label-text">Durată sesiune (min)</span>
              </label>
              <input
                className="input input-bordered w-full"
                disabled={isSaving}
                min={1}
                onChange={(e) => setFormData({ ...formData, sessionDurationMin: parseInt(e.target.value) || 0 })}
                type="number"
                value={formData.sessionDurationMin}
              />
            </div>
          </div>

          {/* Echipament */}
          <div>
            <label className="label">
              <span className="label-text">Echipament necesar</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {PROGRAM_EQUIPMENT_VALUES.map((equipment) => (
                <label className="label cursor-pointer justify-start gap-2" key={equipment}>
                  <input
                    checked={formData.equipment.includes(equipment)}
                    className="checkbox checkbox-sm"
                    disabled={isSaving}
                    onChange={() => handleEquipmentChange(equipment)}
                    type="checkbox"
                  />
                  <span className="label-text text-sm">{getAttributeValueLabel(equipment, t)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Premium */}
          <div>
            <label className="label cursor-pointer justify-start gap-2">
              <input
                checked={formData.isPremium}
                className="checkbox"
                disabled={isSaving}
                onChange={(e) => setFormData({ ...formData, isPremium: e.target.checked })}
                type="checkbox"
              />
              <span className="label-text">Program Premium</span>
            </label>
          </div>

          {/* Antrenori */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="label">
                <span className="label-text font-medium">Antrenorii programului</span>
              </label>
              <button className="btn btn-sm btn-primary" disabled={isSaving} onClick={addCoach} type="button">
                <Plus className="h-4 w-4 mr-1" />
                Adaugă
              </button>
            </div>
            <div className="space-y-4">
              {formData.coaches.length === 0 ? (
                <p className="text-base-content/60 text-center py-8">x</p>
              ) : (
                formData.coaches.map((coach, index) => (
                  <div className="flex gap-4 items-end" key={index}>
                    <div className="flex-1 form-control">
                      <label className="label" htmlFor={`coach-name-${index}`}>
                        <span className="label-text">Nume</span>
                      </label>
                      <input
                        className="input input-bordered"
                        disabled={isSaving}
                        id={`coach-name-${index}`}
                        onChange={(e) => updateCoach(index, "name", e.target.value)}
                        placeholder="Numele antrenorului"
                        value={coach.name}
                      />
                    </div>
                    <div className="flex-1 form-control">
                      <label className="label" htmlFor={`coach-image-${index}`}>
                        <span className="label-text">Adresa imaginii</span>
                      </label>
                      <input
                        className="input input-bordered"
                        disabled={isSaving}
                        id={`coach-image-${index}`}
                        onChange={(e) => updateCoach(index, "image", e.target.value)}
                        placeholder="https://..."
                        value={coach.image}
                      />
                    </div>
                    <button className="btn btn-outline btn-sm" disabled={isSaving} onClick={() => removeCoach(index)} type="button">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="modal-action">
          <button className="btn btn-ghost" disabled={isSaving} onClick={handleClose}>
            Anulează
          </button>
          <button className="btn btn-primary" disabled={isSaving} onClick={handleSave}>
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
      </div>
    </div>
  );
}
