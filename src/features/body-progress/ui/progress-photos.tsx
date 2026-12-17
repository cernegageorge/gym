"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { confirmPhotoUploadAction, deletePhotoAction, startPhotoUploadAction } from "../actions/progress-photo.actions";

import type { ProgressPhotoView } from "@/server/progress-photos/progress-photo.service";

const MAX_SIDE = 1280;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(new Date());
const showDate = (day: string) => {
  const [year, month, date] = day.split("-");
  return `${Number(date)}.${month}.${year}`;
};

/** Redraws the photo as a JPEG of at most 1280 px: smaller upload, and the EXIF data (GPS included) is left behind. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("blob"))), "image/jpeg", 0.8));
}

interface ProgressPhotosProps {
  photos: ProgressPhotoView[];
  enabled: boolean;
  hasConsent?: boolean;
  readOnly?: boolean;
}

export function ProgressPhotos({ photos, enabled, hasConsent = false, readOnly = false }: ProgressPhotosProps) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");

  if (!enabled) {
    return <p className="rounded-xl border border-gray-200 p-4 text-sm text-gray-500 dark:border-gray-700">Pozele de progres nu sunt activate încă.</p>;
  }

  const upload = async (event: React.FormEvent) => {
    event.preventDefault();
    const file = fileInput.current?.files?.[0];
    if (!file) return setError("Alege o poză.");
    if (!hasConsent && !consent) return setError("Bifează acordul ca să poți încărca poze.");
    setError(null);
    setBusy(true);
    try {
      const start = await startPhotoUploadAction(consent);
      if (start.error || !start.data) return setError(start.error ?? "Nu s-a putut începe încărcarea.");

      let image: Blob;
      try {
        image = await shrink(file);
      } catch {
        return setError("Nu pot citi poza. Încearcă o poză JPEG sau PNG.");
      }
      const body = new FormData();
      body.append("file", image, "photo.jpg");
      const response = await fetch(start.data.uploadUrl, { method: "POST", body });
      if (!response.ok) return setError(`Serverul de poze a refuzat încărcarea: ${await response.text()}`);

      const saved = await confirmPhotoUploadAction({ key: start.data.key, takenAt: date, note });
      if (saved.error) return setError(saved.error);
      if (fileInput.current) fileInput.current.value = "";
      setNote("");
      router.refresh();
    } catch {
      setError("Nu s-a putut încărca poza. Verifică conexiunea și încearcă din nou.");
    } finally {
      setBusy(false);
    }
  };

  const remove = (id: string) => {
    if (!window.confirm("Ștergi definitiv această poză?")) return;
    startTransition(async () => {
      const result = await deletePhotoAction(id);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  };

  return (
    <section className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
      {!readOnly && (
        <form className="space-y-3" onSubmit={upload}>
          <h2 className="text-lg font-semibold">Poze de progres</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Fă pozele în aceeași lumină, din aceleași unghiuri (față, profil, spate), ca să vezi diferența în timp.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              Poza
              <input accept="image/jpeg,image/png,image/webp" className="file-input file-input-bordered file-input-sm" ref={fileInput} type="file" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Data
              <input className="input input-bordered input-sm" max={today()} onChange={(e) => setDate(e.target.value)} required type="date" value={date} />
            </label>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Notiță (opțional)
            <input className="input input-bordered input-sm" maxLength={500} onChange={(e) => setNote(e.target.value)} value={note} />
          </label>
          {!hasConsent && (
            <label className="flex items-start gap-2 text-sm">
              <input checked={consent} className="checkbox checkbox-sm mt-0.5" onChange={(e) => setConsent(e.target.checked)} type="checkbox" />
              <span>
                Sunt de acord ca pozele mele să fie păstrate pe serverul Cernega și să poată fi văzute doar de mine și de administratorul
                site-ului. Pot șterge oricând orice poză. Detalii în{" "}
                <a className="link" href="/confidentialitate" target="_blank">
                  politica de confidențialitate
                </a>
                .
              </span>
            </label>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="btn btn-primary btn-sm" disabled={busy} type="submit">
            {busy ? "Se încarcă…" : "Încarcă poza"}
          </button>
        </form>
      )}

      {photos.length === 0 ? (
        <p className="py-4 text-center text-sm text-gray-500">Nicio poză încă.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo) => (
            <figure className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700" key={photo.id}>
              <a href={photo.url} rel="noreferrer" target="_blank">
                <img alt={`Poză din ${showDate(photo.takenAt)}`} className="aspect-[3/4] w-full object-cover" loading="lazy" src={photo.thumbUrl} />
              </a>
              <figcaption className="flex items-center justify-between gap-1 p-2 text-xs">
                <span>
                  <strong>{showDate(photo.takenAt)}</strong>
                  {photo.note && <span className="block text-gray-500">{photo.note}</span>}
                </span>
                {!readOnly && (
                  <button className="btn btn-ghost btn-xs" disabled={pending} onClick={() => remove(photo.id)} title="Șterge" type="button">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
