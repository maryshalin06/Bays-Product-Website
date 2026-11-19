/**
 * Pure pricing maths — no I/O, fully unit-tested.
 *
 * All amounts are integer paise. Indian retail prices (MRP) are GST-inclusive,
 * so tax is *extracted* from the price rather than added on top.
 * Rates here are inputs from the catalogue; they are not legal advice and must
 * be verified by the business's tax advisor (see docs/COMPLIANCE.md).
 */

export interface PricedLine {
  variantId: string;
  unitPriceMinor: number;
  quantity: number;
  gstRateBps: number;
  categoryId?: string;
}

export interface DiscountEffect {
  /** Amount off the merchandise subtotal, in paise. */
  amountMinor: number;
  freeShipping: boolean;
  /** Category scope the discount applied to (empty = whole cart). */
  categoryIds?: string[];
}

export interface ShippingRule {
  freeThresholdMinor: number;
  flatMinor: number;
  /** GST rate on the shipping charge, basis points. */
  gstRateBps: number;
}

export interface Totals {
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
  /** GST contained within totalMinor (informational). */
  taxIncludedMinor: number;
  lineDiscounts: number[];
}

/** GST contained in a GST-inclusive amount. */
export function gstIncluded(inclusiveMinor: number, rateBps: number): number {
  if (inclusiveMinor <= 0 || rateBps <= 0) return 0;
  return inclusiveMinor - Math.round((inclusiveMinor * 10000) / (10000 + rateBps));
}

/** Spread `total` across weights using largest-remainder so the parts sum exactly. */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (total <= 0 || sum <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (total * w) / sum);
  const floors = raw.map(Math.floor);
  let remainder = total - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (remainder <= 0) break;
    floors[i] += 1;
    remainder -= 1;
  }
  return floors;
}

export function computeTotals(
  lines: PricedLine[],
  discount: DiscountEffect | null,
  shipping: ShippingRule,
): Totals {
  const lineTotals = lines.map((l) => l.unitPriceMinor * l.quantity);
  const subtotalMinor = lineTotals.reduce((a, b) => a + b, 0);

  let discountMinor = Math.min(Math.max(discount?.amountMinor ?? 0, 0), subtotalMinor);
  // Allocate the discount only across lines the discount applies to.
  const eligible = lines.map((l, i) =>
    !discount?.categoryIds?.length || (l.categoryId && discount.categoryIds.includes(l.categoryId)) ? lineTotals[i] : 0,
  );
  const eligibleSum = eligible.reduce((a, b) => a + b, 0);
  discountMinor = Math.min(discountMinor, eligibleSum);
  const lineDiscounts = allocate(discountMinor, eligible);

  const afterDiscount = subtotalMinor - discountMinor;
  const shippingMinor =
    lines.length === 0 || discount?.freeShipping || afterDiscount >= shipping.freeThresholdMinor
      ? 0
      : shipping.flatMinor;

  let taxIncludedMinor = 0;
  lines.forEach((l, i) => {
    taxIncludedMinor += gstIncluded(lineTotals[i] - lineDiscounts[i], l.gstRateBps);
  });
  taxIncludedMinor += gstIncluded(shippingMinor, shipping.gstRateBps);

  return {
    subtotalMinor,
    discountMinor,
    shippingMinor,
    totalMinor: afterDiscount + shippingMinor,
    taxIncludedMinor,
    lineDiscounts,
  };
}

/** Split included GST into CGST+SGST (same state) or IGST (inter-state). */
export function gstBreakdown(taxIncludedMinor: number, sellerState: string, placeOfSupplyState: string) {
  const same = sellerState.trim().toLowerCase() === placeOfSupplyState.trim().toLowerCase();
  if (same) {
    const cgst = Math.floor(taxIncludedMinor / 2);
    return { cgst, sgst: taxIncludedMinor - cgst, igst: 0 };
  }
  return { cgst: 0, sgst: 0, igst: taxIncludedMinor };
}
