import { z } from "zod";
import { fail, json, readJson, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { capturePayment, markPaymentFailed } from "@/lib/checkout";
import { verifyCheckoutSignature } from "@/lib/payments/razorpay";

const schema = z.object({
  razorpay_order_id: z.string().min(5).max(64),
  razorpay_payment_id: z.string().min(5).max(64),
  razorpay_signature: z.string().min(10).max(200),
});

/**
 * Called by the browser after Razorpay Checkout succeeds. We verify the HMAC signature
 * server-side; the webhook remains the source of truth and this call is idempotent with it.
 */
export async function POST(req: Request) {
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 10 * 60_000)) return fail("Too many requests.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid payment response.", 422);
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = parsed.data;

  if (!verifyCheckoutSignature(oid, pid, sig)) {
    await markPaymentFailed(oid, "Signature verification failed").catch(() => undefined);
    return fail("We couldn't verify this payment.", 400);
  }
  const payment = await db.payment.findUnique({ where: { providerOrderId: oid }, include: { order: true } });
  if (!payment) return fail("Order not found.", 404);

  const outcome = await capturePayment({ providerOrderId: oid, providerPaymentId: pid, amountMinor: payment.amountMinor, source: "client" });
  if (outcome.status === "refund_due") return json({ ok: false, refundDue: true, orderNumber: payment.order.number });
  if (outcome.status === "amount_mismatch" || outcome.status === "unknown_order") return fail("Payment could not be confirmed.", 409);
  return json({ ok: true, orderNumber: payment.order.number, trackingToken: payment.order.trackingToken });
}
