"use client";

import { useState } from "react";
import { ImageUp, Loader2 } from "lucide-react";
import { useI18n } from "locales/client";

import { EMPTY_VALUES, type ProductDraft } from "@/features/tools/food-calculator/lib/product-draft";
import { parseNutritionLabel } from "@/features/tools/food-calculator/lib/label-parser";

/** The photo scaled so its long side is about 2000 px, in grey with stretched contrast: what Tesseract reads best. */
async function prepareImage(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(3, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const grey = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    pixels[i] = grey;
    min = Math.min(min, grey);
    max = Math.max(max, grey);
  }
  const range = Math.max(1, max - min);
  for (let i = 0; i < pixels.length; i += 4) {
    const value = ((pixels[i] - min) / range) * 255;
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
  }
  context.putImageData(image, 0, 0);

  return canvas;
}

/**
 * Reads the nutrition table from a photo, in the browser: the photo never leaves the device. Tesseract (Apache-2.0)
 * downloads its program and the Romanian and English language data from the jsDelivr CDN the first time.
 */
export function LabelPanel({ barcode, onRead }: { barcode: string | null; onRead: (draft: ProductDraft) => void }) {
  const t = useI18n();
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const read = async (file: File) => {
    setFailed(false);
    setProgress(0);
    try {
      const [{ createWorker, PSM }, image] = await Promise.all([import("tesseract.js"), prepareImage(file)]);
      const worker = await createWorker("ron+eng", 1, {
        logger: (message: { status: string; progress: number }) => {
          if (message.status === "recognizing text") setProgress(Math.round(message.progress * 100));
        },
      });
      try {
        // One block of text: the rows of a nutrition table stay together instead of being read column by column.
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const { data } = await worker.recognize(image);
        onRead({ barcode, name: "", brand: null, servingGrams: null, values: parseNutritionLabel(data.text), source: "label" });
      } finally {
        await worker.terminate();
      }
    } catch {
      setFailed(true);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-base-content/70">{t("tools.food-calculator.scan.photo_hint")}</p>

      <label className={`btn btn-primary w-full rounded-xl ${progress !== null ? "btn-disabled" : ""}`}>
        <ImageUp className="w-5 h-5" />
        {t("tools.food-calculator.scan.photo_pick")}
        <input
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={progress !== null}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) read(file);
          }}
          type="file"
        />
      </label>

      {progress !== null && (
        <p className="flex items-center gap-2 text-sm text-base-content/70" role="status">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("tools.food-calculator.scan.reading", { progress })}
        </p>
      )}

      {failed && (
        <div className="rounded-xl bg-warning/10 p-3 text-sm text-base-content" role="alert">
          <p>{t("tools.food-calculator.scan.read_error")}</p>
          <button
            className="btn btn-sm btn-ghost mt-2 rounded-xl"
            onClick={() => onRead({ barcode, name: "", brand: null, servingGrams: null, values: EMPTY_VALUES, source: "label" })}
            type="button"
          >
            {t("tools.food-calculator.scan.enter_manually")}
          </button>
        </div>
      )}
    </div>
  );
}
