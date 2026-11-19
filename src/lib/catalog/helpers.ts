import type { Paise, Product, SortKey } from "./types";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
];

export function lowestPrice(p: Product): Paise {
  return Math.min(...p.variants.map((v) => v.priceInPaise));
}
export function highestPrice(p: Product): Paise {
  return Math.max(...p.variants.map((v) => v.priceInPaise));
}
export function isSortKey(value: string | undefined): value is SortKey {
  return !!value && SORT_OPTIONS.some((o) => o.value === value);
}
