"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertPermission, ForbiddenError } from "@/lib/auth/guards";
import { audit } from "@/lib/audit";
import { cancelOrder, CheckoutError, processRefund } from "@/lib/checkout";
import { sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/env";
import { ORDER_STATUS_LABEL } from "@/lib/orders";
import type { OrderStatus } from "@/generated/prisma/enums";
import type { Permission } from "@/lib/rbac";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

async function guard(p: Permission) {
  try {
    return await assertPermission(p);
  } catch (e) {
    if (e instanceof ForbiddenError) return null;
    throw e;
  }
}

/** Allowed manual transitions. Cancellation and payment are handled by their own actions. */
const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PLACED: ["CONFIRMED", "PACKED", "SHIPPED"],
  CONFIRMED: ["PACKED", "SHIPPED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  RETURN_REQUESTED: ["RETURNED", "DELIVERED"],
};

const statusSchema = z.object({
  orderId: z.string().min(1),
  to: z.enum(["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED"]),
  carrier: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  trackingUrl: z.string().trim().max(300).refine((u) => !u || u.startsWith("https://"), "Tracking link must start with https://").optional(),
  notify: z.boolean().optional(),
});

export async function updateOrderStatus(input: z.input<typeof statusSchema>): Promise<ActionResult> {
  const user = await guard("orders.write");
  if (!user) return { ok: false, error: "You don't have permission to update orders." };
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { orderId, to, carrier, trackingNumber, trackingUrl, notify } = parsed.data;

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found." };
  if (!NEXT[order.status]?.includes(to)) return { ok: false, error: `Can't move an order from “${ORDER_STATUS_LABEL[order.status]}” to “${ORDER_STATUS_LABEL[to]}”.` };

  const txError = await db.$transaction(async (tx) => {
    const claimed = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: to } });
    if (claimed.count !== 1) throw new CheckoutError("CONFLICT", "The order changed while you were editing. Refresh and try again.");
    if (to === "SHIPPED") {
      await tx.shipment.create({
        data: { orderId, carrier: carrier || null, trackingNumber: trackingNumber || null, trackingUrl: trackingUrl || null, status: "IN_TRANSIT", shippedAt: new Date() },
      });
    }
    if (to === "DELIVERED") {
      await tx.shipment.updateMany({ where: { orderId, status: { in: ["PENDING", "IN_TRANSIT", "OUT_FOR_DELIVERY"] } }, data: { status: "DELIVERED", deliveredAt: new Date() } });
    }
    if (to === "RETURNED") {
      const items = await tx.orderItem.findMany({ where: { orderId } });
      for (const i of items) {
        if (!i.variantId) continue;
        await tx.$executeRaw`UPDATE "Inventory" SET "onHand" = "onHand" + ${i.quantity}, "updatedAt" = now() WHERE "variantId" = ${i.variantId}`;
        await tx.inventoryMovement.create({ data: { variantId: i.variantId, delta: i.quantity, reason: "RETURN", orderId, actorId: user.id } });
      }
    }
    const extra = to === "SHIPPED" && (carrier || trackingNumber) ? ` via ${[carrier, trackingNumber].filter(Boolean).join(" ")}` : "";
    await tx.orderEvent.create({ data: { orderId, type: `STATUS_${to}`, message: `Marked ${ORDER_STATUS_LABEL[to].toLowerCase()}${extra}.`, actorId: user.id } });
  }).then(() => null, (e) => {
    if (e instanceof CheckoutError) return e;
    throw e;
  });
  if (txError) return { ok: false, error: txError.message };

  await audit({ actorId: user.id, action: "order.status", entity: "Order", entityId: orderId, metadata: { from: order.status, to } });
  if (notify && (to === "SHIPPED" || to === "DELIVERED")) {
    const link = `${siteUrl()}/order/${order.trackingToken}`;
    const body = to === "SHIPPED"
      ? `Good news — your Bay's order ${order.number} is on its way${carrier ? ` with ${carrier}` : ""}.${trackingNumber ? `\nTracking number: ${trackingNumber}` : ""}\n\nTrack it here: ${link}`
      : `Your Bay's order ${order.number} has been delivered. We hope you enjoy it!\n\nOrder details: ${link}`;
    await sendMail({ to: order.email, subject: `Order ${order.number}: ${ORDER_STATUS_LABEL[to].toLowerCase()}`, text: body }).catch((e) => console.error("[mail]", e));
  }
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true, message: `Order marked ${ORDER_STATUS_LABEL[to].toLowerCase()}.` };
}

export async function adminCancelOrder(orderId: string, reason: string): Promise<ActionResult> {
  const user = await guard("orders.write");
  if (!user) return { ok: false, error: "You don't have permission to cancel orders." };
  const r = reason.trim().slice(0, 200);
  if (r.length < 3) return { ok: false, error: "Give a short reason for the cancellation." };
  try {
    const { refundQueued } = await cancelOrder(orderId, { reason: r, actorId: user.id });
    await audit({ actorId: user.id, action: "order.cancel", entity: "Order", entityId: orderId, metadata: { reason: r } });
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, message: refundQueued ? "Order cancelled. A refund is queued — process it below." : "Order cancelled." };
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function adminProcessRefund(refundId: string): Promise<ActionResult> {
  const user = await guard("orders.refund");
  if (!user) return { ok: false, error: "You don't have permission to issue refunds." };
  const refund = await db.refund.findUnique({ where: { id: refundId } });
  if (!refund) return { ok: false, error: "Refund not found." };
  try {
    await processRefund(refundId, user.id);
    await audit({ actorId: user.id, action: "refund.process", entity: "Refund", entityId: refundId, metadata: { amountMinor: refund.amountMinor } });
    revalidatePath(`/admin/orders/${refund.orderId}`);
    return { ok: true, message: "Refund sent to the payment provider." };
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, error: e.message };
    console.error("[refund]", e);
    return { ok: false, error: "The payment provider rejected the refund. Check the Razorpay dashboard, then retry." };
  }
}

export async function adminRetryRefund(refundId: string): Promise<ActionResult> {
  const user = await guard("orders.refund");
  if (!user) return { ok: false, error: "You don't have permission to issue refunds." };
  await db.refund.updateMany({ where: { id: refundId, status: "FAILED" }, data: { status: "REQUESTED" } });
  return adminProcessRefund(refundId);
}

export async function adminAddNote(orderId: string, note: string): Promise<ActionResult> {
  const user = await guard("orders.write");
  if (!user) return { ok: false, error: "You don't have permission." };
  const n = note.trim().slice(0, 500);
  if (!n) return { ok: false, error: "Note is empty." };
  await db.orderEvent.create({ data: { orderId, type: "NOTE", message: n, actorId: user.id } });
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true, message: "Note added." };
}
