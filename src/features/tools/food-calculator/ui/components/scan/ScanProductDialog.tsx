"use client";

import { useState } from "react";
import { useI18n } from "locales/client";

import type { ProductDraft } from "@/features/tools/food-calculator/lib/product-draft";
import type { Food } from "@/entities/food/types/food.types";

import { ProductConfirmForm } from "@/features/tools/food-calculator/ui/components/scan/ProductConfirmForm";
import { LabelPanel } from "@/features/tools/food-calculator/ui/components/scan/LabelPanel";
import { BarcodePanel } from "@/features/tools/food-calculator/ui/components/scan/BarcodePanel";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Tab = "barcode" | "label";

interface ScanProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSignedIn: boolean;
  onConfirmed: (food: Food, saved: boolean) => void;
}

/** Add a packaged product: by barcode / QR code (Open Food Facts) or by a photo of its nutrition table. */
export function ScanProductDialog({ open, onOpenChange, isSignedIn, onConfirmed }: ScanProductDialogProps) {
  const t = useI18n();
  const [tab, setTab] = useState<Tab>("barcode");
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  /** A barcode Open Food Facts does not know, kept for the product read from the label */
  const [pendingBarcode, setPendingBarcode] = useState<string | null>(null);

  const changeOpen = (next: boolean) => {
    if (!next) {
      setDraft(null);
      setTab("barcode");
      setPendingBarcode(null);
    }
    onOpenChange(next);
  };

  return (
    <Dialog onOpenChange={changeOpen} open={open}>
      <DialogContent className="max-w-lg max-h-[92dvh] bg-base-100 dark:bg-base-100">
        <DialogHeader>
          <DialogTitle>{draft ? t("tools.food-calculator.scan.confirm_title") : t("tools.food-calculator.scan.title")}</DialogTitle>
          {!draft && <DialogDescription>{t("tools.food-calculator.scan.description")}</DialogDescription>}
        </DialogHeader>

        {draft ? (
          <ProductConfirmForm
            draft={draft}
            isSignedIn={isSignedIn}
            onBack={() => setDraft(null)}
            onConfirmed={(food, saved) => {
              onConfirmed(food, saved);
              changeOpen(false);
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="tabs tabs-boxed inline-flex" role="tablist">
              <button
                aria-selected={tab === "barcode"}
                className={`tab ${tab === "barcode" ? "tab-active" : ""}`}
                onClick={() => setTab("barcode")}
                role="tab"
                type="button"
              >
                {t("tools.food-calculator.scan.tab_barcode")}
              </button>
              <button
                aria-selected={tab === "label"}
                className={`tab ${tab === "label" ? "tab-active" : ""}`}
                onClick={() => setTab("label")}
                role="tab"
                type="button"
              >
                {t("tools.food-calculator.scan.tab_label")}
              </button>
            </div>

            {tab === "barcode" ? (
              <BarcodePanel
                onFound={setDraft}
                onNotFound={(barcode) => {
                  setPendingBarcode(barcode);
                  setTab("label");
                }}
              />
            ) : (
              <LabelPanel barcode={pendingBarcode} onRead={setDraft} />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
