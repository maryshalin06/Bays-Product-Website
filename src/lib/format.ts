import type { Paise } from "@/lib/catalog/types";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const inrPrecise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₹1,299 — whole rupees when exact, otherwise two decimals. */
export function formatPaise(paise: Paise): string {
  return paise % 100 === 0 ? inr.format(paise / 100) : inrPrecise.format(paise / 100);
}

export function percentOff(priceInPaise: Paise, compareAtInPaise?: Paise): number | null {
  if (!compareAtInPaise || compareAtInPaise <= priceInPaise) return null;
  return Math.round(((compareAtInPaise - priceInPaise) / compareAtInPaise) * 100);
}

/** Litres price × millilitres, rounded to the nearest paisa. */
export function refillPrice(pricePerLitreInPaise: Paise, ml: number): Paise {
  return Math.round((pricePerLitreInPaise * ml) / 1000);
}

export function formatMl(ml: number): string {
  return ml >= 1000 ? `${ml % 1000 === 0 ? ml / 1000 : (ml / 1000).toFixed(2).replace(/0$/, "")} L` : `${ml} ml`;
}
