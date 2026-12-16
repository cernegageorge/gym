"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { useI18n } from "locales/client";
import { ExerciseAttributeValueEnum } from "@prisma/client";
import { zodResolver } from "@hookform/resolvers/zod";

import { SessionWithExercises } from "../types/program.types";
import { descriptionInAllLanguages, titleInAllLanguages, romanianText } from "../lib/romanian-text";
import { PROGRAM_EQUIPMENT_VALUES } from "../lib/program-options";
import { updateSession } from "../actions/update-session.action";

import { generateSlugsForAllLanguages } from "@/shared/lib/slug";
import { getAttributeValueLabel } from "@/shared/lib/attribute-value-translation";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const sessionSchema = z.object({
  title: z.string().min(1, "Titlul este obligatoriu"),
  description: z.string().min(1, "Descrierea este obligatorie"),
  estimatedMinutes: z.number().min(5, "Cel puțin 5 minute"),
  isPremium: z.boolean(),
  equipment: z.array(z.nativeEnum(ExerciseAttributeValueEnum)),
});

type SessionFormData = z.infer<typeof sessionSchema>;

interface EditSessionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: SessionWithExercises;
}

export function EditSessionModal({ open, onOpenChange, session }: EditSessionModalProps) {
  const t = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<ExerciseAttributeValueEnum[]>(session.equipment);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SessionFormData>({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      title: romanianText({ en: session.titleEn, base: session.title }),
      description: romanianText({ en: session.descriptionEn, base: session.description }),
      estimatedMinutes: session.estimatedMinutes,
      isPremium: session.isPremium,
      equipment: session.equipment,
    },
  });

  const toggleEquipment = (equipment: ExerciseAttributeValueEnum) => {
    const newEquipment = selectedEquipment.includes(equipment)
      ? selectedEquipment.filter((e) => e !== equipment)
      : [...selectedEquipment, equipment];

    setSelectedEquipment(newEquipment);
    setValue("equipment", newEquipment);
  };

  const onSubmit = async (data: SessionFormData) => {
    setIsLoading(true);
    try {
      const titles = titleInAllLanguages(data.title);
      const slugs = generateSlugsForAllLanguages(titles);

      await updateSession({
        sessionId: session.id,
        equipment: data.equipment,
        estimatedMinutes: data.estimatedMinutes,
        isPremium: data.isPremium,
        ...titles,
        ...descriptionInAllLanguages(data.description),
        ...slugs,
      });

      onOpenChange(false);
      window.location.reload(); // Refresh to show updated session
    } catch (error) {
      console.error("Error updating session:", error);
      alert("Sesiunea nu a putut fi actualizată");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedEquipment(session.equipment);
    onOpenChange(false);
  };

  return (
    <Dialog onOpenChange={handleClose} open={open}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editează sesiunea</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Titlu</Label>
              <Input id="edit-title" {...register("title")} />
              {errors.title && <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>}
            </div>
            <div>
              <Label htmlFor="edit-description">Descriere</Label>
              <Textarea id="edit-description" {...register("description")} rows={3} />
              {errors.description && <p className="text-sm text-red-500 mt-1">{errors.description.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-estimatedMinutes">Durată estimată (minute)</Label>
              <Input id="edit-estimatedMinutes" min="5" type="number" {...register("estimatedMinutes", { valueAsNumber: true })} />
              {errors.estimatedMinutes && <p className="text-sm text-red-500 mt-1">{errors.estimatedMinutes.message}</p>}
            </div>
            <div className="flex items-center space-x-2 pt-8">
              <Switch defaultChecked={session.isPremium} id="edit-isPremium" onCheckedChange={(checked) => setValue("isPremium", checked)} />
              <Label htmlFor="edit-isPremium">Sesiune Premium</Label>
            </div>
          </div>

          <div>
            <Label>Echipament necesar</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {PROGRAM_EQUIPMENT_VALUES.map((value) => (
                <Badge
                  className="cursor-pointer"
                  key={value}
                  onClick={() => toggleEquipment(value)}
                  variant={selectedEquipment.includes(value) ? "default" : "outline"}
                >
                  {getAttributeValueLabel(value, t)}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button onClick={handleClose} type="button" variant="outline">
              Anulează
            </Button>
            <Button disabled={isLoading} type="submit">
              {isLoading ? "Se actualizează..." : "Actualizează"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
