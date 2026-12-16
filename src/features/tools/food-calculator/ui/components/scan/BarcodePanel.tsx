"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Search } from "lucide-react";
import { useI18n } from "locales/client";

import type { BarcodeProduct } from "@/server/nutrition/barcode-lookup";
import type { ProductDraft } from "@/features/tools/food-calculator/lib/product-draft";

import { extractGtin } from "@/features/tools/food-calculator/lib/product-code";

type Status = "idle" | "camera" | "looking_up";
type ErrorKey = "camera_denied" | "camera_unsupported" | "invalid_code" | "qr_without_product" | "not_found" | "lookup_error";

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code"] as const;

async function fetchProduct(code: string): Promise<BarcodeProduct | null> {
  const response = await fetch(`/api/foods/barcode/${code}`);
  if (!response.ok) throw new Error(`Barcode lookup failed: ${response.status}`);
  return ((await response.json()) as { product: BarcodeProduct | null }).product;
}

/** Reads a barcode or a GS1 QR code with the camera (or typed in) and looks the product up in Open Food Facts. */
export function BarcodePanel({ onFound, onNotFound }: { onFound: (draft: ProductDraft) => void; onNotFound: (barcode: string) => void }) {
  const t = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const lookUp = useCallback(
    async (raw: string) => {
      setError(null);
      setNotFoundCode(null);
      const gtin = extractGtin(raw);
      if (!gtin) {
        setError(/^\d+$/.test(raw.trim()) ? "invalid_code" : "qr_without_product");
        return;
      }

      setStatus("looking_up");
      try {
        const product = await fetchProduct(gtin);
        if (!product) {
          setError("not_found");
          setNotFoundCode(gtin);
          return;
        }
        onFound({
          barcode: product.barcode,
          name: product.name,
          brand: product.brand,
          servingGrams: product.servingGrams,
          values: product.values,
          source: "openfoodfacts",
          sourceUrl: product.sourceUrl,
          imageUrl: product.imageUrl,
        });
      } catch {
        setError("lookup_error");
      } finally {
        setStatus("idle");
      }
    },
    [onFound],
  );

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("camera_unsupported");
      return;
    }

    try {
      // The native detector where the browser has one (Chrome on Android), otherwise the ZXing WebAssembly build.
      const { BarcodeDetector } = await import("barcode-detector/ponyfill");
      const detector = new BarcodeDetector({ formats: [...FORMATS] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      setStatus("camera");

      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();

      const scan = async () => {
        if (!streamRef.current) return;
        try {
          const [code] = await detector.detect(video);
          if (code?.rawValue) {
            stopCamera();
            await lookUp(code.rawValue);
            return;
          }
        } catch {
          // A frame that cannot be read yet: try the next one.
        }
        window.setTimeout(scan, 250);
      };
      scan();
    } catch (cameraError) {
      stopCamera();
      setStatus("idle");
      setError(cameraError instanceof DOMException && cameraError.name === "NotAllowedError" ? "camera_denied" : "camera_unsupported");
    }
  };

  return (
    <div className="space-y-4">
      {/* One video element for the whole life of the panel, so the stream can be attached before the camera view shows. */}
      <div className={status === "camera" ? "space-y-2" : "hidden"}>
        <div className="relative overflow-hidden rounded-xl bg-black">
          <video className="w-full aspect-[4/3] object-cover" muted playsInline ref={videoRef} />
          <div aria-hidden className="pointer-events-none absolute inset-x-8 top-1/2 h-1/3 -translate-y-1/2 rounded-lg border-2 border-white/80" />
        </div>
        <p className="text-sm text-base-content/70">{t("tools.food-calculator.scan.camera_hint")}</p>
        <button
          className="btn btn-ghost btn-sm rounded-xl"
          onClick={() => {
            stopCamera();
            setStatus("idle");
          }}
          type="button"
        >
          {t("tools.food-calculator.scan.camera_stop")}
        </button>
      </div>

      {status !== "camera" && (
        <button className="btn btn-primary w-full rounded-xl" disabled={status === "looking_up"} onClick={startCamera} type="button">
          <Camera className="w-5 h-5" />
          {t("tools.food-calculator.scan.camera_start")}
        </button>
      )}

      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          lookUp(manualCode);
        }}
      >
        <label className="block text-sm font-semibold text-base-content" htmlFor="manual-barcode">
          {t("tools.food-calculator.scan.manual_label")}
        </label>
        <div className="flex gap-2">
          <input
            autoComplete="off"
            className="input input-bordered w-full rounded-xl"
            id="manual-barcode"
            inputMode="numeric"
            maxLength={14}
            onChange={(event) => setManualCode(event.target.value.replace(/\D/g, ""))}
            placeholder={t("tools.food-calculator.scan.manual_placeholder")}
            value={manualCode}
          />
          <button className="btn btn-outline rounded-xl" disabled={manualCode.length < 8 || status === "looking_up"} type="submit">
            <Search className="w-4 h-4" />
            {t("tools.food-calculator.scan.search")}
          </button>
        </div>
      </form>

      {status === "looking_up" && (
        <p className="flex items-center gap-2 text-sm text-base-content/70" role="status">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("tools.food-calculator.scan.looking_up")}
        </p>
      )}

      {error && (
        <div className="rounded-xl bg-warning/10 p-3 text-sm text-base-content" role="alert">
          <p>{t(`tools.food-calculator.scan.${error}`)}</p>
          {notFoundCode && (
            <button className="btn btn-sm btn-primary mt-2 rounded-xl" onClick={() => onNotFound(notFoundCode)} type="button">
              {t("tools.food-calculator.scan.read_label_instead")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
