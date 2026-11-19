import "server-only";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";
import { computeTotals, type PricedLine, type Totals } from "@/lib/pricing";
import { evaluateDiscount } from "@/lib/discounts";
import { getSettings } from "@/lib/settings";
import { checkPincode, violatesProductRestriction } from "@/lib/serviceability";
import type { CartLineInput, AddressInput } from "@/lib/validators";
import { paymentMode } from "@/lib/env";
import { refundRazorpayPayment } from "@/lib/payments/razorpay";
import { sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/env";

export class CheckoutError extends Error {
  constructor(public code: string, message: string, public details?: unknown) {
    super(message);
  }
}
class StockUnavailable extends Error {}

export interface CartIssue {
  variantId?: string;
  code: "UNAVAILABLE" | "INSUFFICIENT_STOCK" | "RESTRICTED" | "COLD_CHAIN" | "PINCODE";
  message: string;
  available?: number;
}

export interface PricedCartLine extends PricedLine {
  productId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  sku: string;
  imageUrl: string;
  imageAlt: string;
  categorySlug: string;
  requiresColdChain: boolean;
  available: number;
}

export interface PricedCart {
  lines: PricedCartLine[];
  issues: CartIssue[];
  discount: { code: string; applied: boolean; reason?: string; amountMinor: number; freeShipping: boolean } | null;
  totals: Totals;
  shipping: { freeThresholdMinor: number; flatMinor: number; gstRateBps: number };
  pincode?: { serviceable: boolean; city?: string; state?: string; deliveryDays?: number };
}

const MAX_LINE_QTY = 10;

/** Re-prices a client-supplied cart from the database. The client's prices are never trusted. */
export async function priceCart(
  rawLines: CartLineInput[],
  opts: { code?: string; pincode?: string; userId?: string | null } = {},
): Promise<PricedCart> {
  const settings = await getSettings();
  const merged = new Map<string, number>();
  for (const l of rawLines) merged.set(l.variantId, Math.min((merged.get(l.variantId) ?? 0) + l.quantity, 50));

  const variants = merged.size
    ? await db.productVariant.findMany({
        where: { id: { in: [...merged.keys()] } },
        include: {
          inventory: true,
          product: { include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
        },
      })
    : [];
  const byId = new Map(variants.map((v) => [v.id, v]));

  const issues: CartIssue[] = [];
  const lines: PricedCartLine[] = [];
  for (const [variantId, qtyWanted] of merged) {
    const v = byId.get(variantId);
    if (!v || !v.isActive || v.product.status !== "PUBLISHED" || !v.product.category.isActive) {
      issues.push({ variantId, code: "UNAVAILABLE", message: "An item in your cart is no longer available and was removed." });
      continue;
    }
    const available = v.inventory ? Math.max(0, v.inventory.onHand - v.inventory.reserved) : 0;
    const quantity = Math.min(qtyWanted, MAX_LINE_QTY);
    if (available < quantity) {
      issues.push({
        variantId,
        code: "INSUFFICIENT_STOCK",
        available,
        message: available === 0 ? `${v.product.name} (${v.name}) is sold out.` : `Only ${available} of ${v.product.name} (${v.name}) left.`,
      });
    }
    lines.push({
      variantId,
      productId: v.productId,
      productSlug: v.product.slug,
      productName: v.product.name,
      variantName: v.name,
      sku: v.sku,
      imageUrl: v.product.images[0]?.url ?? "",
      imageAlt: v.product.images[0]?.alt ?? v.product.name,
      unitPriceMinor: v.priceMinor,
      quantity,
      gstRateBps: v.product.gstRateBps,
      categoryId: v.product.categoryId,
      categorySlug: v.product.category.slug,
      requiresColdChain: v.product.requiresColdChain || v.product.category.requiresColdChain,
      available,
    });
  }

  // Delivery availability
  let pincodeInfo: PricedCart["pincode"];
  if (opts.pincode) {
    const area = await checkPincode(opts.pincode);
    pincodeInfo = { serviceable: area.serviceable, city: area.city, state: area.state, deliveryDays: area.deliveryDays };
    if (!area.serviceable) {
      issues.push({ code: "PINCODE", message: area.reason ?? "We can't deliver to this PIN code yet." });
    } else {
      for (const l of lines) {
        const v = byId.get(l.variantId)!;
        if (l.requiresColdChain && !area.coldChain) {
          issues.push({ variantId: l.variantId, code: "COLD_CHAIN", message: `${l.productName} needs cold-chain delivery, which isn't available at ${opts.pincode} yet.` });
        }
        if (violatesProductRestriction(v.product.deliveryRestrictions, opts.pincode)) {
          issues.push({ variantId: l.variantId, code: "RESTRICTED", message: `${l.productName} can't be delivered to ${opts.pincode}.` });
        }
      }
    }
  }

  // Discount
  let discountEffect = null as null | { amountMinor: number; freeShipping: boolean; categoryIds?: string[] };
  let discount: PricedCart["discount"] = null;
  const code = opts.code?.trim().toUpperCase();
  if (code) {
    const rule = await db.discount.findUnique({ where: { code } });
    const subtotal = lines.reduce((s, l) => s + l.unitPriceMinor * l.quantity, 0);
    if (!rule) {
      discount = { code, applied: false, reason: "That code isn't valid.", amountMinor: 0, freeShipping: false };
    } else {
      const eligible = lines
        .filter((l) => !rule.categoryIds.length || (l.categoryId && rule.categoryIds.includes(l.categoryId)))
        .reduce((s, l) => s + l.unitPriceMinor * l.quantity, 0);
      const userUses = opts.userId
        ? await db.order.count({ where: { userId: opts.userId, discountCode: rule.code, status: { notIn: ["CANCELLED", "PENDING_PAYMENT"] } } })
        : 0;
      const result = evaluateDiscount(rule, { subtotalMinor: subtotal, eligibleSubtotalMinor: eligible, userUses });
      if (result.ok) {
        discountEffect = result.effect;
        discount = { code, applied: true, amountMinor: result.effect.amountMinor, freeShipping: result.effect.freeShipping };
      } else {
        discount = { code, applied: false, reason: result.reason, amountMinor: 0, freeShipping: false };
      }
    }
  }

  const totals = computeTotals(lines, discountEffect, settings.shipping);
  if (discount?.applied) discount.amountMinor = totals.discountMinor;
  return { lines, issues, discount, totals, shipping: settings.shipping, pincode: pincodeInfo };
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function generateOrderNumber(now = new Date()): string {
  const yy = String(now.getUTCFullYear()).slice(2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const bytes = crypto.randomBytes(5);
  let suffix = "";
  for (const b of bytes) suffix += CROCKFORD[b % 32];
  return `BAY-${yy}${mm}${dd}-${suffix}`;
}

type Tx = Prisma.TransactionClient;

/** Atomically reserve stock. The WHERE clause makes overselling impossible under concurrency. */
async function reserve(tx: Tx, variantId: string, qty: number) {
  const n = await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = "reserved" + ${qty}, "updatedAt" = now()
    WHERE "variantId" = ${variantId} AND "onHand" - "reserved" >= ${qty}`;
  if (n !== 1) throw new StockUnavailable(variantId);
}
async function release(tx: Tx, variantId: string, qty: number) {
  await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = GREATEST("reserved" - ${qty}, 0), "updatedAt" = now()
    WHERE "variantId" = ${variantId}`;
}
async function sellReserved(tx: Tx, variantId: string, qty: number) {
  const n = await tx.$executeRaw`UPDATE "Inventory" SET "onHand" = "onHand" - ${qty}, "reserved" = "reserved" - ${qty}, "updatedAt" = now()
    WHERE "variantId" = ${variantId} AND "reserved" >= ${qty} AND "onHand" >= ${qty}`;
  if (n !== 1) throw new StockUnavailable(variantId);
}
async function sellFresh(tx: Tx, variantId: string, qty: number) {
  const n = await tx.$executeRaw`UPDATE "Inventory" SET "onHand" = "onHand" - ${qty}, "updatedAt" = now()
    WHERE "variantId" = ${variantId} AND "onHand" - "reserved" >= ${qty}`;
  if (n !== 1) throw new StockUnavailable(variantId);
}

export interface CreateOrderInput {
  lines: CartLineInput[];
  email: string;
  phone?: string;
  address: AddressInput;
  discountCode?: string;
  note?: string;
  userId?: string | null;
}

/** Validates, prices and reserves stock, creating an order in PENDING_PAYMENT. */
export async function createPendingOrder(input: CreateOrderInput) {
  const priced = await priceCart(input.lines, { code: input.discountCode, pincode: input.address.pincode, userId: input.userId });
  if (priced.lines.length === 0) throw new CheckoutError("EMPTY_CART", "Your cart is empty.", priced.issues);
  if (priced.issues.length) throw new CheckoutError("CART_INVALID", priced.issues[0].message, priced.issues);
  if (input.discountCode && priced.discount && !priced.discount.applied) {
    throw new CheckoutError("DISCOUNT_INVALID", priced.discount.reason ?? "Discount code isn't valid.");
  }
  const settings = await getSettings();
  const wanted = [...priced.lines].sort((a, b) => a.variantId.localeCompare(b.variantId)); // stable lock order

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        for (const l of wanted) await reserve(tx, l.variantId, l.quantity);

        if (priced.discount?.applied) {
          const n = await tx.$executeRaw`UPDATE "Discount" SET "usedCount" = "usedCount" + 1
            WHERE "code" = ${priced.discount.code} AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
          if (n !== 1) throw new CheckoutError("DISCOUNT_INVALID", "This code has just been fully redeemed.");
        }

        const order = await tx.order.create({
          data: {
            number: generateOrderNumber(),
            userId: input.userId ?? null,
            email: input.email,
            phone: input.phone ?? input.address.phone,
            status: "PENDING_PAYMENT",
            subtotalMinor: priced.totals.subtotalMinor,
            discountMinor: priced.totals.discountMinor,
            shippingMinor: priced.totals.shippingMinor,
            taxIncludedMinor: priced.totals.taxIncludedMinor,
            totalMinor: priced.totals.totalMinor,
            discountCode: priced.discount?.applied ? priced.discount.code : null,
            shippingAddress: input.address as unknown as Prisma.InputJsonValue,
            placeOfSupplyState: input.address.state,
            customerNote: input.note || null,
            items: {
              create: priced.lines.map((l) => ({
                variantId: l.variantId,
                productName: l.productName,
                variantName: l.variantName,
                sku: l.sku,
                unitPriceMinor: l.unitPriceMinor,
                quantity: l.quantity,
                gstRateBps: l.gstRateBps,
                lineTotalMinor: l.unitPriceMinor * l.quantity,
              })),
            },
            events: { create: { type: "ORDER_CREATED", message: "Order created, awaiting payment." } },
          },
          include: { items: true },
        });
        return { order, priced, sellerState: settings.business.state };
      });
    } catch (e) {
      if (e instanceof StockUnavailable) {
        throw new CheckoutError("OUT_OF_STOCK", "One of the items in your cart just sold out. Please review your cart.");
      }
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002" && attempt < 2) continue; // order-number collision
      throw e;
    }
  }
  throw new CheckoutError("ORDER_NUMBER", "Could not create the order. Please try again.");
}

export async function attachPayment(orderId: string, providerOrderId: string, amountMinor: number) {
  return db.payment.create({
    data: { orderId, providerOrderId, amountMinor, provider: paymentMode() === "simulated" ? "simulated" : "razorpay" },
  });
}

export type CaptureOutcome =
  | { status: "confirmed"; orderId: string }
  | { status: "already"; orderId: string }
  | { status: "refund_due"; orderId: string }
  | { status: "amount_mismatch"; orderId: string }
  | { status: "unknown_order" };

/**
 * Marks a payment as captured and the order as placed. Idempotent and safe under
 * concurrent delivery of the webhook and the browser callback.
 */
export async function capturePayment(input: {
  providerOrderId: string;
  providerPaymentId: string;
  amountMinor: number;
  method?: string | null;
  source: "webhook" | "client" | "simulated";
}): Promise<CaptureOutcome> {
  const payment = await db.payment.findUnique({ where: { providerOrderId: input.providerOrderId }, include: { order: { include: { items: true } } } });
  if (!payment) return { status: "unknown_order" };
  const order = payment.order;

  if (payment.status === "CAPTURED") return { status: "already", orderId: order.id };
  if (payment.amountMinor !== input.amountMinor) {
    await db.orderEvent.create({
      data: { orderId: order.id, type: "PAYMENT_AMOUNT_MISMATCH", message: `Payment of ${input.amountMinor} paise did not match expected ${payment.amountMinor}; not confirmed (${input.source}).` },
    });
    return { status: "amount_mismatch", orderId: order.id };
  }

  const claim = async (tx: Tx) => {
    const res = await tx.payment.updateMany({
      where: { id: payment.id, status: { in: ["CREATED", "AUTHORIZED", "FAILED"] } },
      data: { status: "CAPTURED", providerPaymentId: input.providerPaymentId, method: input.method ?? null, failureReason: null },
    });
    return res.count === 1;
  };

  try {
    const outcome = await db.$transaction(async (tx) => {
      if (!(await claim(tx))) return { status: "already", orderId: order.id } as const;
      const items = [...order.items].filter((i) => i.variantId).sort((a, b) => a.variantId!.localeCompare(b.variantId!));
      const wasPending = order.status === "PENDING_PAYMENT";
      if (wasPending || order.status === "CANCELLED") {
        for (const i of items) {
          if (wasPending) await sellReserved(tx, i.variantId!, i.quantity);
          else await sellFresh(tx, i.variantId!, i.quantity);
          await tx.inventoryMovement.create({ data: { variantId: i.variantId!, delta: -i.quantity, reason: "SALE", orderId: order.id } });
        }
        if (!wasPending && order.discountCode) {
          await tx.discount.updateMany({ where: { code: order.discountCode }, data: { usedCount: { increment: 1 } } });
        }
        await tx.order.update({
          where: { id: order.id },
          data: { status: "PLACED", placedAt: new Date(), cancelReason: null },
        });
        await tx.orderEvent.create({ data: { orderId: order.id, type: "PAYMENT_CAPTURED", message: `Payment received (${input.method ?? "online"}). Order placed.` } });
      }
      return { status: "confirmed", orderId: order.id } as const;
    });
    if (outcome.status === "confirmed") await notifyOrderPlaced(order.id).catch((err) => console.error("[mail] order confirmation failed", err));
    return outcome;
  } catch (e) {
    if (!(e instanceof StockUnavailable)) throw e;
    // Money was received but stock can no longer be honoured: record the payment, cancel, queue a refund.
    await db.$transaction(async (tx) => {
      await claim(tx);
      if (order.status === "PENDING_PAYMENT") {
        for (const i of order.items) if (i.variantId) await release(tx, i.variantId, i.quantity);
      }
      await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED", cancelReason: "Stock unavailable after payment" } });
      await tx.refund.create({ data: { orderId: order.id, paymentId: payment.id, amountMinor: payment.amountMinor, reason: "Stock unavailable after payment", status: "REQUESTED" } });
      await tx.orderEvent.create({ data: { orderId: order.id, type: "REFUND_QUEUED", message: "Payment received but items are no longer available. A full refund has been queued." } });
    });
    return { status: "refund_due", orderId: order.id };
  }
}

export async function markPaymentFailed(providerOrderId: string, reason: string) {
  const p = await db.payment.findUnique({ where: { providerOrderId } });
  if (!p || p.status === "CAPTURED") return;
  await db.payment.update({ where: { id: p.id }, data: { status: "FAILED", failureReason: reason.slice(0, 300) } });
  await db.orderEvent.create({ data: { orderId: p.orderId, type: "PAYMENT_FAILED", message: `Payment attempt failed: ${reason.slice(0, 200)}` } });
}

const CANCELLABLE: OrderStatus[] = ["PENDING_PAYMENT", "PLACED", "CONFIRMED", "PACKED"];

/** Cancels an order, releasing or restocking inventory and queueing a refund for paid orders. */
export async function cancelOrder(orderId: string, opts: { reason: string; actorId?: string | null }) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
    if (!order) throw new CheckoutError("NOT_FOUND", "Order not found.");
    if (!CANCELLABLE.includes(order.status)) throw new CheckoutError("NOT_CANCELLABLE", "This order has already shipped and can't be cancelled. You can request a return instead.");

    const claim = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: "CANCELLED", cancelReason: opts.reason } });
    if (claim.count !== 1) throw new CheckoutError("CONFLICT", "The order changed while cancelling. Please retry.");

    const paid = order.payments.find((p) => p.status === "CAPTURED");
    for (const i of order.items) {
      if (!i.variantId) continue;
      if (order.status === "PENDING_PAYMENT") {
        await release(tx, i.variantId, i.quantity);
      } else {
        await tx.$executeRaw`UPDATE "Inventory" SET "onHand" = "onHand" + ${i.quantity}, "updatedAt" = now() WHERE "variantId" = ${i.variantId}`;
        await tx.inventoryMovement.create({ data: { variantId: i.variantId, delta: i.quantity, reason: "CANCELLATION", orderId, actorId: opts.actorId ?? null, note: opts.reason } });
      }
    }
    if (order.discountCode) {
      await tx.$executeRaw`UPDATE "Discount" SET "usedCount" = GREATEST("usedCount" - 1, 0) WHERE "code" = ${order.discountCode}`;
    }
    if (paid) {
      await tx.refund.create({ data: { orderId, paymentId: paid.id, amountMinor: paid.amountMinor, reason: `Cancellation: ${opts.reason}`, status: "REQUESTED", requestedBy: opts.actorId ?? null } });
    }
    await tx.orderEvent.create({ data: { orderId, type: "ORDER_CANCELLED", message: `Order cancelled: ${opts.reason}`, actorId: opts.actorId ?? null } });
    return { refundQueued: !!paid };
  });
}

/** Cancels unpaid orders whose stock reservation has aged out. Run from a scheduled job. */
export async function expireStaleOrders(minutes = 30): Promise<number> {
  const cutoff = new Date(Date.now() - minutes * 60_000);
  const stale = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", createdAt: { lt: cutoff }, payments: { none: { status: "CAPTURED" } } },
    select: { id: true },
    take: 200,
  });
  let n = 0;
  for (const o of stale) {
    try {
      await cancelOrder(o.id, { reason: "Payment not completed in time" });
      n++;
    } catch {
      /* raced with a payment; leave it */
    }
  }
  return n;
}

/** Executes a queued refund through the payment provider. */
export async function processRefund(refundId: string, actorId: string | null) {
  const refund = await db.refund.findUnique({ where: { id: refundId }, include: { payment: true } });
  if (!refund) throw new CheckoutError("NOT_FOUND", "Refund not found.");
  if (!refund.payment?.providerPaymentId) throw new CheckoutError("NO_PAYMENT", "This refund has no captured payment to refund.");

  const claim = await db.refund.updateMany({ where: { id: refundId, status: { in: ["REQUESTED", "APPROVED"] } }, data: { status: "APPROVED", processedBy: actorId } });
  if (claim.count !== 1) throw new CheckoutError("ALREADY_PROCESSED", "This refund has already been processed.");

  const processed = await db.refund.aggregate({ where: { paymentId: refund.paymentId, status: "PROCESSED" }, _sum: { amountMinor: true } });
  if ((processed._sum.amountMinor ?? 0) + refund.amountMinor > refund.payment.amountMinor) {
    await db.refund.update({ where: { id: refundId }, data: { status: "FAILED" } });
    throw new CheckoutError("OVER_REFUND", "Refund would exceed the amount paid.");
  }

  try {
    const mode = paymentMode();
    const result =
      mode === "simulated"
        ? { id: `sim_rfnd_${crypto.randomBytes(6).toString("hex")}`, status: "processed" }
        : await refundRazorpayPayment(refund.payment.providerPaymentId, refund.amountMinor, { refundId });
    await db.$transaction(async (tx) => {
      await tx.refund.update({ where: { id: refundId }, data: { status: "PROCESSED", providerRefundId: result.id } });
      const total = (processed._sum.amountMinor ?? 0) + refund.amountMinor;
      await tx.payment.update({ where: { id: refund.payment!.id }, data: { status: total >= refund.payment!.amountMinor ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
      await tx.orderEvent.create({ data: { orderId: refund.orderId, type: "REFUND_PROCESSED", message: `Refund of ₹${(refund.amountMinor / 100).toFixed(2)} processed.`, actorId } });
    });
    return result;
  } catch (e) {
    await db.refund.update({ where: { id: refundId }, data: { status: "FAILED" } });
    throw e;
  }
}

/** Order confirmation email to the customer. Best-effort: never blocks payment capture. */
export async function notifyOrderPlaced(orderId: string) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!o) return;
  const rs = (m: number) => `Rs ${(m / 100).toFixed(2)}`;
  const lines = o.items.map((i) => `- ${i.productName} (${i.variantName}) x ${i.quantity}: ${rs(i.lineTotalMinor)}`).join("\n");
  await sendMail({
    to: o.email,
    subject: `Your Bay's order ${o.number} is confirmed`,
    text:
      `Thank you for shopping with Bay's!\n\nOrder ${o.number}\n${lines}\n\n` +
      `Delivery: ${o.shippingMinor ? rs(o.shippingMinor) : "Free"}\nTotal paid: ${rs(o.totalMinor)} (includes ${rs(o.taxIncludedMinor)} GST)\n\n` +
      `Track your order: ${siteUrl()}/order/${o.trackingToken}\n\nGoodness for everyday life,\nBay's`,
  });
}
