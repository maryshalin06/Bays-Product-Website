import type { DiscountEffect } from "./pricing";

export interface DiscountRule {
  code: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number;
  maxDiscountMinor: number | null;
  minSubtotalMinor: number;
  maxUses: number | null;
  usedCount: number;
  perUserLimit: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  categoryIds: string[];
  isActive: boolean;
}

export type DiscountResult =
  | { ok: true; effect: DiscountEffect }
  | { ok: false; reason: string };

export function evaluateDiscount(
  rule: DiscountRule,
  ctx: { subtotalMinor: number; eligibleSubtotalMinor: number; now?: Date; userUses?: number },
): DiscountResult {
  const now = ctx.now ?? new Date();
  if (!rule.isActive) return { ok: false, reason: "This code isn't active." };
  if (rule.startsAt && now < rule.startsAt) return { ok: false, reason: "This code isn't valid yet." };
  if (rule.endsAt && now > rule.endsAt) return { ok: false, reason: "This code has expired." };
  if (rule.maxUses !== null && rule.usedCount >= rule.maxUses) return { ok: false, reason: "This code has been fully redeemed." };
  if (rule.perUserLimit !== null && (ctx.userUses ?? 0) >= rule.perUserLimit)
    return { ok: false, reason: "You've already used this code." };
  if (ctx.subtotalMinor < rule.minSubtotalMinor)
    return { ok: false, reason: `Add items worth ₹${Math.ceil((rule.minSubtotalMinor - ctx.subtotalMinor) / 100)} more to use this code.` };
  if (rule.categoryIds.length && ctx.eligibleSubtotalMinor <= 0)
    return { ok: false, reason: "This code doesn't apply to the items in your cart." };

  const base = rule.categoryIds.length ? ctx.eligibleSubtotalMinor : ctx.subtotalMinor;
  let amount = 0;
  if (rule.type === "PERCENT") {
    amount = Math.floor((base * rule.value) / 10000);
    if (rule.maxDiscountMinor !== null) amount = Math.min(amount, rule.maxDiscountMinor);
  } else if (rule.type === "FIXED") {
    amount = Math.min(rule.value, base);
  }
  return {
    ok: true,
    effect: { amountMinor: amount, freeShipping: rule.type === "FREE_SHIPPING", categoryIds: rule.categoryIds },
  };
}
