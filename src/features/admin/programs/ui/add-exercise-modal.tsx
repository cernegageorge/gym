"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { useState, useEffect } from "react";
import { Plus, Trash2, Search } from "lucide-react";
import { WorkoutSetType, WorkoutSetUnit } from "@prisma/client";
import { zodResolver } from "@hookform/resolvers/zod";


import { ExerciseWithAttributes } from "../types/program.types";
import { romanianText } from "../lib/romanian-text";
import { addExerciseToSession, getExercises } from "../actions/add-exercise.action";

import { CreateSuggestedSetData, SUGGESTED_SET_TEMPLATES } from "@/features/programs/lib/suggested-sets-helpers";

const exerciseSchema = z.object({
  exerciseId: z.string().min(1, "Alege un exercițiu"),
  instructions: z.string().min(1, "Instrucțiunile sunt obligatorii"),
  suggestedSets: z.array(
    z.object({
      setIndex: z.number(),
      types: z.array(z.nativeEnum(WorkoutSetType)),
      valuesInt: z.array(z.number()).optional(),
      valuesSec: z.array(z.number()).optional(),
      units: z.array(z.nativeEnum(WorkoutSetUnit)).optional(),
    }),
  ),
});

type ExerciseFormData = z.infer<typeof exerciseSchema>;

interface AddExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string;
  nextOrder: number;
}

export function AddExerciseModal({ open, onOpenChange, sessionId, nextOrder }: AddExerciseModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [exercises, setExercises] = useState<ExerciseWithAttributes[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<ExerciseWithAttributes | null>(null);
  const [suggestedSets, setSuggestedSets] = useState<any[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ExerciseFormData>({
    resolver: zodResolver(exerciseSchema),
    defaultValues: {
      suggestedSets: [],
    },
  });

  // Load exercises
  useEffect(() => {
    if (open) {
      loadExercises();
    }
  }, [open, searchTerm]);

  const loadExercises = async () => {
    try {
      const data = await getExercises(searchTerm);
      setExercises(data);
    } catch (error) {
      console.error("Error loading exercises:", error);
    }
  };

  const selectExercise = (exercise: ExerciseWithAttributes) => {
    setSelectedExercise(exercise);
    setValue("exerciseId", exercise.id);

    // Set default suggested sets based on exercise type
    const defaultSets = SUGGESTED_SET_TEMPLATES.strengthTraining();
    setSuggestedSets(defaultSets);
    setValue("suggestedSets", defaultSets);
  };

  const addSet = () => {
    const newSet = {
      setIndex: suggestedSets.length,
      types: [WorkoutSetType.WEIGHT, WorkoutSetType.REPS],
      valuesInt: [20, 10],
      units: [WorkoutSetUnit.kg],
    };
    const newSets = [...suggestedSets, newSet];
    setSuggestedSets(newSets);
    setValue("suggestedSets", newSets);
  };

  const removeSet = (index: number) => {
    const newSets = suggestedSets.filter((_, i) => i !== index);
    // Reindex sets
    const reindexedSets = newSets.map((set, i) => ({ ...set, setIndex: i }));
    setSuggestedSets(reindexedSets);
    setValue("suggestedSets", reindexedSets);
  };

  const updateSet = (index: number, field: string, value: any) => {
    const newSets = [...suggestedSets];
    newSets[index] = { ...newSets[index], [field]: value };
    setSuggestedSets(newSets);
    setValue("suggestedSets", newSets);
  };

  const getTemplate = (template: string) => {
    let sets: CreateSuggestedSetData[] = [];
    switch (template) {
      case "strength":
        sets = SUGGESTED_SET_TEMPLATES.strengthTraining();
        break;
      case "bodyweight":
        sets = SUGGESTED_SET_TEMPLATES.bodyweight();
        break;
      case "timed":
        sets = SUGGESTED_SET_TEMPLATES.timed();
        break;
    }
    setSuggestedSets(sets);
    setValue("suggestedSets", sets);
  };

  const onSubmit = async (data: ExerciseFormData) => {
    setIsLoading(true);
    try {
      await addExerciseToSession({
        sessionId,
        exerciseId: data.exerciseId,
        order: nextOrder,
        instructions: data.instructions,
        instructionsEn: data.instructions,
        suggestedSets: data.suggestedSets,
      });

      handleClose();
      window.location.reload(); // Refresh to show new exercise
    } catch (error) {
      console.error("Error adding exercise:", error);
      alert("Exercițiul nu a putut fi adăugat");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedExercise(null);
    setSuggestedSets([]);
    setSearchTerm("");
    onOpenChange(false);
  };

  const strengthTemplate = () => getTemplate("strength");
  const bodyweightTemplate = () => getTemplate("bodyweight");
  const timedTemplate = () => getTemplate("timed");

  return (
    <>
      {open && (
        <div className="modal modal-open">
          <div className="modal-box w-11/12 max-w-4xl h-full max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">Adaugă un exercițiu</h3>
              <button className="btn btn-sm btn-circle btn-ghost" onClick={handleClose}>
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 h-full">
              {/* Exercise Selection */}
              {!selectedExercise && (
                <div className="card bg-base-100 h-full">
                  <div className="card-body">
                    <h2 className="card-title">Alege un exercițiu</h2>
                    <div className="space-y-4 h-full">
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-base-content/60" />
                        <input
                          className="input input-bordered w-full pl-10"
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="Caută un exercițiu..."
                          value={searchTerm}
                        />
                      </div>

                      <div className="grid gap-2  overflow-y-auto">
                        {exercises.map((exercise) => (
                          <div
                            className="flex items-center justify-between p-3 border border-base-300 rounded-lg cursor-pointer hover:bg-base-200"
                            key={exercise.id}
                            onClick={() => selectExercise(exercise)}
                          >
                            <div>
                              <h4 className="font-medium">{romanianText({ en: exercise.nameEn, base: exercise.name })}</h4>
                            </div>
                            <button className="btn btn-sm btn-primary">Alege</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Selected Exercise & Configuration */}
              {selectedExercise && (
                <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
                  {/* Exercise Info */}
                  <div className="card bg-base-100 shadow-xl h-full">
                    <div className="card-body">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="card-title">{romanianText({ en: selectedExercise.nameEn, base: selectedExercise.name })}</h2>
                        </div>
                        <button className="btn btn-outline" onClick={() => setSelectedExercise(null)} type="button">
                          Schimbă
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="card bg-base-100 shadow-xl">
                    <div className="card-body h-full">
                      <h2 className="card-title">Instrucțiuni</h2>
                      <div className="space-y-4">
                        <div className="form-control">
                          <label className="label" htmlFor="instructions">
                            <span className="label-text">Instrucțiuni</span>
                          </label>
                          <textarea
                            className="textarea textarea-bordered"
                            id="instructions"
                            {...register("instructions")}
                            placeholder="Indicații pentru acest exercițiu în acest program..."
                            rows={3}
                          />
                          {errors.instructions && <div className="text-sm text-error mt-1">{errors.instructions.message}</div>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Suggested Sets */}
                  <div className="card bg-base-100 shadow-xl">
                    <div className="card-body">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="card-title">Serii sugerate</h2>
                        <div className="flex gap-2">
                          <button className="btn btn-sm btn-outline" onClick={strengthTemplate} type="button">
                            Forță
                          </button>
                          <button className="btn btn-sm btn-outline" onClick={bodyweightTemplate} type="button">
                            Greutatea corpului
                          </button>
                          <button className="btn btn-sm btn-outline" onClick={timedTemplate} type="button">
                            Cronometrat
                          </button>
                          <button className="btn btn-sm btn-primary" onClick={addSet} type="button">
                            <Plus className="h-4 w-4 mr-1" />
                            Adaugă
                          </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {suggestedSets.map((set, index) => (
                          <div className="flex items-center gap-3 p-3 border border-base-300 rounded-lg" key={index}>
                            <div className="w-8 h-8 bg-primary text-primary-content rounded-full flex items-center justify-center text-sm font-semibold">
                              {index + 1}
                            </div>
                            <div className="flex-1 grid grid-cols-5 gap-2">
                              <div className="form-control">
                                <label className="label">
                                  <span className="label-text text-xs">Type</span>
                                </label>
                                <select
                                  className="select select-bordered select-sm"
                                  onChange={(e) => {
                                    const type = e.target.value;
                                    if (type === WorkoutSetType.WEIGHT) {
                                      updateSet(index, "types", [WorkoutSetType.WEIGHT, WorkoutSetType.REPS]);
                                    } else {
                                      updateSet(index, "types", [type]);
                                    }
                                  }}
                                  value={set.types?.[0] || ""}
                                >
                                  <option value="">Alege</option>
                                  <option value={WorkoutSetType.WEIGHT}>Greutate + repetări</option>
                                  <option value={WorkoutSetType.REPS}>Doar repetări</option>
                                  <option value={WorkoutSetType.TIME}>Timp</option>
                                  <option value={WorkoutSetType.BODYWEIGHT}>Greutatea corpului</option>
                                </select>
                              </div>
                              
                              {/* Weight field - only show if WEIGHT type is selected */}
                              {set.types?.includes(WorkoutSetType.WEIGHT) && (
                                <div className="form-control">
                                  <label className="label">
                                    <span className="label-text text-xs">Greutate</span>
                                  </label>
                                  <input
                                    className="input input-bordered input-sm"
                                    inputMode="decimal"
                                    min={0}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      const parsed = raw === "" ? 0 : Number.parseFloat(raw);
                                      const weightValue = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
                                      const repsValue = set.valuesInt?.[1] || 10;
                                      updateSet(index, "valuesInt", [weightValue, repsValue]);
                                    }}
                                    placeholder="kg"
                                    step="0.1"
                                    type="number"
                                    value={set.valuesInt?.[0] || ""}
                                  />
                                </div>
                              )}
                              
                              {/* Reps field - show for WEIGHT and REPS types */}
                              {(set.types?.includes(WorkoutSetType.REPS) || set.types?.includes(WorkoutSetType.WEIGHT)) && (
                                <div className="form-control">
                                  <label className="label">
                                    <span className="label-text text-xs">Repetări</span>
                                  </label>
                                  <input
                                    className="input input-bordered input-sm"
                                    onChange={(e) => {
                                      const repsValue = parseInt(e.target.value) || 0;
                                      if (set.types?.includes(WorkoutSetType.WEIGHT)) {
                                        const weightValue = set.valuesInt?.[0] || 20;
                                        updateSet(index, "valuesInt", [weightValue, repsValue]);
                                      } else {
                                        updateSet(index, "valuesInt", [repsValue]);
                                      }
                                    }}
                                    placeholder="repetări"
                                    type="number"
                                    value={set.types?.includes(WorkoutSetType.WEIGHT) ? set.valuesInt?.[1] || "" : set.valuesInt?.[0] || ""}
                                  />
                                </div>
                              )}
                              
                              {/* Bodyweight field - only show if BODYWEIGHT type is selected */}
                              {set.types?.includes(WorkoutSetType.BODYWEIGHT) && (
                                <div className="form-control">
                                  <label className="label">
                                    <span className="label-text text-xs">Greutatea corpului</span>
                                  </label>
                                  <input
                                    className="input input-bordered input-sm"
                                    placeholder="✔"
                                    readOnly
                                    value="✔"
                                  />
                                </div>
                              )}
                              
                              {/* Time field - only show if TIME type is selected */}
                              {set.types?.includes(WorkoutSetType.TIME) && (
                                <div className="form-control">
                                  <label className="label">
                                    <span className="label-text text-xs">Timp (secunde)</span>
                                  </label>
                                  <input
                                    className="input input-bordered input-sm"
                                    onChange={(e) => updateSet(index, "valuesSec", [parseInt(e.target.value) || 0])}
                                    placeholder="secunde"
                                    type="number"
                                    value={set.valuesSec?.[0] || ""}
                                  />
                                </div>
                              )}
                              
                              {/* Unit field - only show if WEIGHT type is selected */}
                              {set.types?.includes(WorkoutSetType.WEIGHT) && (
                                <div className="form-control">
                                  <label className="label">
                                    <span className="label-text text-xs">Unitate</span>
                                  </label>
                                  <select
                                    className="select select-bordered select-sm"
                                    onChange={(e) => updateSet(index, "units", [e.target.value])}
                                    value={set.units?.[0] || ""}
                                  >
                                    <option value="">Alege</option>
                                    <option value={WorkoutSetUnit.kg}>kg</option>
                                    <option value={WorkoutSetUnit.lbs}>lbs</option>
                                  </select>
                                </div>
                              )}
                            </div>
                            <button className="btn btn-sm btn-outline" onClick={() => removeSet(index)} type="button">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}

                        {suggestedSets.length === 0 && (
                          <div className="text-center py-8 border-2 border-dashed border-base-300 rounded-lg">
                            <p className="text-base-content/60 mb-3">Nicio serie configurată</p>
                            <button className="btn btn-sm btn-primary" onClick={addSet} type="button">
                              <Plus className="h-4 w-4 mr-1" />
                              Adaugă prima serie
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-4">
                    <button className="btn btn-outline" onClick={handleClose} type="button">
                      Anulează
                    </button>
                    <button className="btn btn-primary" disabled={isLoading} type="submit">
                      {isLoading ? "Se adaugă..." : "Adaugă exercițiul"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
