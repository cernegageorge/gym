"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useI18n } from "locales/client";
import { ProgramLevel, ExerciseAttributeValueEnum } from "@prisma/client";
import { zodResolver } from "@hookform/resolvers/zod";

import { descriptionInAllLanguages, titleInAllLanguages } from "../lib/romanian-text";
import { PROGRAM_EQUIPMENT_VALUES, PROGRAM_LEVELS, PROGRAM_TYPE_VALUES } from "../lib/program-options";
import { createProgram } from "../actions/create-program.action";

import { getAttributeValueLabel } from "@/shared/lib/attribute-value-translation";

const programSchema = z.object({
  // Pasul 1: informații generale
  title: z.string().min(1, "Titlul este obligatoriu"),
  description: z.string().min(1, "Descrierea este obligatorie"),
  category: z.string().min(1, "Categoria este obligatorie"),
  image: z.string().url("Adresa imaginii nu este validă"),
  level: z.nativeEnum(ProgramLevel),
  type: z.nativeEnum(ExerciseAttributeValueEnum),

  // Pasul 2: configurare
  durationWeeks: z.number().min(1, "Cel puțin o săptămână"),
  sessionsPerWeek: z.number().min(1, "Cel puțin o sesiune pe săptămână"),
  sessionDurationMin: z.number().min(5, "Cel puțin 5 minute"),
  equipment: z.array(z.nativeEnum(ExerciseAttributeValueEnum)),
  isPremium: z.boolean(),

  // Pasul 3: antrenori
  coaches: z.array(
    z.object({
      name: z.string().min(1, "Numele este obligatoriu"),
      image: z.string().url("Adresa imaginii nu este validă"),
      order: z.number(),
    }),
  ),
});

type ProgramFormData = z.infer<typeof programSchema>;

interface CreateProgramFormProps {
  currentStep: number;
  onStepComplete: (step: number) => void;
  onSuccess: () => void;
  onCancel: () => void;
}

export function CreateProgramForm({ currentStep, onStepComplete, onSuccess, onCancel }: CreateProgramFormProps) {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<ExerciseAttributeValueEnum[]>([]);
  
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProgramFormData>({
    resolver: zodResolver(programSchema),
    defaultValues: {
      level: ProgramLevel.BEGINNER,
      type: ExerciseAttributeValueEnum.STRENGTH,
      durationWeeks: 4,
      sessionsPerWeek: 3,
      sessionDurationMin: 30,
      isPremium: true,
      equipment: [],
      coaches: [],
      title: "",
      description: "",
      category: "",
      image: "",
    },
  });

  const coaches = watch("coaches") || [];

  const addCoach = () => {
    const newCoaches = [...coaches, { name: "", image: "", order: coaches.length }];
    setValue("coaches", newCoaches);
  };

  const removeCoach = (index: number) => {
    const newCoaches = coaches.filter((_, i) => i !== index);
    setValue("coaches", newCoaches);
  };

  const toggleEquipment = (equipment: ExerciseAttributeValueEnum) => {
    const newEquipment = selectedEquipment.includes(equipment)
      ? selectedEquipment.filter((e) => e !== equipment)
      : [...selectedEquipment, equipment];

    setSelectedEquipment(newEquipment);
    setValue("equipment", newEquipment);
  };

  const onSubmit = async (data: ProgramFormData) => {
    if (currentStep < 3) {
      onStepComplete(currentStep);
      return;
    }

    setIsLoading(true);
    try {
      await createProgram({ ...data, ...titleInAllLanguages(data.title), ...descriptionInAllLanguages(data.description) });
      onSuccess();
    } catch (error) {
      console.error("Error creating program:", error);
      alert("Programul nu a putut fi creat");
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <h2 className="card-title">Informații generale</h2>
        <div className="space-y-4">
          <div className="form-control">
            <label className="label" htmlFor="title">
              <span className="label-text">Titlu</span>
            </label>
            <input className="input input-bordered" id="title" {...register("title")} />
            {errors.title && <div className="text-sm text-error mt-1">{errors.title.message}</div>}
          </div>
          <div className="form-control">
            <label className="label" htmlFor="description">
              <span className="label-text">Descriere</span>
            </label>
            <textarea className="textarea textarea-bordered h-24" id="description" {...register("description")} />
            {errors.description && <div className="text-sm text-error mt-1">{errors.description.message}</div>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="form-control">
              <label className="label" htmlFor="category">
                <span className="label-text">Categorie</span>
              </label>
              <input className="input input-bordered" id="category" {...register("category")} placeholder="ex: Forță" />
              {errors.category && <div className="text-sm text-error mt-1">{errors.category.message}</div>}
            </div>
            <div className="form-control">
              <label className="label" htmlFor="image">
                <span className="label-text">Adresa imaginii</span>
              </label>
              <input className="input input-bordered" id="image" {...register("image")} placeholder="https://..." />
              {errors.image && <div className="text-sm text-error mt-1">{errors.image.message}</div>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="form-control">
              <label className="label" htmlFor="level">
                <span className="label-text">Nivel</span>
              </label>
              <select
                className="select select-bordered"
                defaultValue={ProgramLevel.BEGINNER}
                onChange={(e) => setValue("level", e.target.value as ProgramLevel)}
              >
                {PROGRAM_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-control">
              <label className="label" htmlFor="type">
                <span className="label-text">Type</span>
              </label>
              <select
                className="select select-bordered"
                defaultValue={ExerciseAttributeValueEnum.STRENGTH}
                onChange={(e) => setValue("type", e.target.value as ExerciseAttributeValueEnum)}
              >
                {PROGRAM_TYPE_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {getAttributeValueLabel(value, t)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <h2 className="card-title">Configurarea programului</h2>
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="form-control">
              <label className="label" htmlFor="durationWeeks">
                <span className="label-text">Durată (săptămâni)</span>
              </label>
              <input
                className="input input-bordered"
                id="durationWeeks"
                min="1"
                type="number"
                {...register("durationWeeks", { valueAsNumber: true })}
              />
              {errors.durationWeeks && <div className="text-sm text-error mt-1">{errors.durationWeeks.message}</div>}
            </div>
            <div className="form-control">
              <label className="label" htmlFor="sessionsPerWeek">
                <span className="label-text">Sesiuni/săptămână</span>
              </label>
              <input
                className="input input-bordered"
                id="sessionsPerWeek"
                min="1"
                type="number"
                {...register("sessionsPerWeek", { valueAsNumber: true })}
              />
              {errors.sessionsPerWeek && <div className="text-sm text-error mt-1">{errors.sessionsPerWeek.message}</div>}
            </div>
            <div className="form-control">
              <label className="label" htmlFor="sessionDurationMin">
                <span className="label-text">Durată sesiune (min)</span>
              </label>
              <input
                className="input input-bordered"
                id="sessionDurationMin"
                min="5"
                type="number"
                {...register("sessionDurationMin", { valueAsNumber: true })}
              />
              {errors.sessionDurationMin && <div className="text-sm text-error mt-1">{errors.sessionDurationMin.message}</div>}
            </div>
          </div>

          <div>
            <label className="label">
              <span className="label-text">Echipament necesar</span>
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {PROGRAM_EQUIPMENT_VALUES.map((value) => (
                <div
                  className={`badge cursor-pointer ${selectedEquipment.includes(value) ? "badge-primary" : "badge-outline"}`}
                  key={value}
                  onClick={() => toggleEquipment(value)}
                >
                  {getAttributeValueLabel(value, t)}
                </div>
              ))}
            </div>
          </div>

          <div className="form-control">
            <label className="label cursor-pointer justify-start gap-2">
              <input
                className="toggle toggle-primary"
                defaultChecked={true}
                id="isPremium"
                onChange={(e) => setValue("isPremium", e.target.checked)}
                type="checkbox"
              />
              <span className="label-text">Program Premium</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body">
        <div className="flex items-center justify-between mb-4">
          <h2 className="card-title">Antrenorii programului</h2>
          <button className="btn btn-sm btn-primary" onClick={addCoach} type="button">
            <Plus className="h-4 w-4 mr-1" />
            Adaugă
          </button>
        </div>
        <div className="space-y-4">
          {coaches.length === 0 ? (
            <p className="text-base-content/60 text-center py-8">Niciun antrenor adăugat. Apasă pe &quot;Adaugă&quot; ca să începi.</p>
          ) : (
            coaches.map((_, index) => (
              <div className="flex gap-4 items-end" key={index}>
                <div className="flex-1 form-control">
                  <label className="label" htmlFor={`coach-name-${index}`}>
                    <span className="label-text">Nume</span>
                  </label>
                  <input
                    className="input input-bordered"
                    id={`coach-name-${index}`}
                    {...register(`coaches.${index}.name`)}
                    placeholder="Numele antrenorului"
                  />
                </div>
                <div className="flex-1 form-control">
                  <label className="label" htmlFor={`coach-image-${index}`}>
                    <span className="label-text">Adresa imaginii</span>
                  </label>
                  <input
                    className="input input-bordered"
                    id={`coach-image-${index}`}
                    {...register(`coaches.${index}.image`)}
                    placeholder="https://..."
                  />
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => removeCoach(index)} type="button">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  return (
    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
      {currentStep === 1 && renderStep1()}
      {currentStep === 2 && renderStep2()}
      {currentStep === 3 && renderStep3()}

      <div className="flex justify-between pt-6 border-t border-base-300">
        <button className="btn btn-outline" onClick={onCancel} type="button">
          Anulează
        </button>
        <button className="btn btn-primary" disabled={isLoading} type="submit">
          {currentStep === 3 ? (isLoading ? "Se creează..." : "Creează programul") : "Continuă"}
        </button>
      </div>
    </form>
  );
}
