import { z } from "zod";

import type { LabelValues } from "@/entities/food/lib/nutrition-checks";

import { SiteConfig } from "@/shared/config/site-config";

// Product lookup in Open Food Facts (https://world.openfoodfacts.org, data under the ODbL licence).
// The values are crowd-sourced, so the client shows them with the consistency checks for the user to confirm.

export interface BarcodeProduct {
  barcode: string;
  name: string;
  brand: string | null;
  quantity: string | null;
  servingGrams: number | null;
  values: LabelValues;
  imageUrl: string | null;
  sourceUrl: string;
}

const number = z.coerce.number().finite().nonnegative().optional().catch(undefined);

const offResponseSchema = z.object({
  status: z.number(),
  product: z
    .object({
      product_name_ro: z.string().optional(),
      product_name: z.string().optional(),
      generic_name: z.string().optional(),
      brands: z.string().optional(),
      quantity: z.string().optional(),
      serving_quantity: number,
      image_front_small_url: z.string().url().optional(),
      nutriments: z
        .object({
          "energy-kcal_100g": number,
          "energy-kj_100g": number,
          energy_100g: number,
          fat_100g: number,
          "saturated-fat_100g": number,
          carbohydrates_100g: number,
          sugars_100g: number,
          fiber_100g: number,
          proteins_100g: number,
          salt_100g: number,
        })
        .partial()
        .default({}),
    })
    .optional(),
});

const round = (value: number | undefined, digits = 1) =>
  value === undefined ? null : Math.round(value * 10 ** digits) / 10 ** digits;

/** The product for `barcode`, null when Open Food Facts does not know it. Throws when the service cannot be reached. */
export async function lookupBarcode(barcode: string): Promise<BarcodeProduct | null> {
  const fields = "product_name_ro,product_name,generic_name,brands,quantity,serving_quantity,image_front_small_url,nutriments";
  const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=${fields}`, {
    // Open Food Facts asks API clients to name themselves.
    headers: { "User-Agent": `${SiteConfig.title}/1.0 (${SiteConfig.prodUrl})` },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 86400 },
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`);

  const parsed = offResponseSchema.safeParse(await response.json());
  if (!parsed.success || parsed.data.status !== 1 || !parsed.data.product) return null;

  const { product } = parsed.data;
  const n = product.nutriments;
  // energy_100g is in kJ.
  const kj = n["energy-kj_100g"] ?? n.energy_100g;
  const kcal = n["energy-kcal_100g"] ?? (kj !== undefined ? kj / 4.184 : undefined);
  const name = (product.product_name_ro || product.product_name || product.generic_name || "").trim();

  return {
    barcode,
    name: name || `Produs ${barcode}`,
    brand: product.brands?.split(",")[0]?.trim() || null,
    quantity: product.quantity?.trim() || null,
    servingGrams: product.serving_quantity && product.serving_quantity > 0 ? round(product.serving_quantity) : null,
    values: {
      kcal: round(kcal, 0),
      kj: round(kj, 0),
      fat: round(n.fat_100g),
      satFat: round(n["saturated-fat_100g"]),
      carbs: round(n.carbohydrates_100g),
      sugars: round(n.sugars_100g),
      fibre: round(n.fiber_100g),
      protein: round(n.proteins_100g),
      salt: round(n.salt_100g, 2),
    },
    imageUrl: product.image_front_small_url ?? null,
    sourceUrl: `https://world.openfoodfacts.org/product/${barcode}`,
  };
}
