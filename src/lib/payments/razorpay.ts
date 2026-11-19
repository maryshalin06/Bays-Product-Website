import crypto from "node:crypto";
import Razorpay from "razorpay";

/**
 * Razorpay integration. Server-only.
 * - Orders are created server-side with the amount we computed from the database.
 * - Checkout-callback signatures and webhook signatures are verified with HMAC-SHA256
 *   and constant-time comparison before any order is marked paid.
 * - Raw card data never touches this app: Razorpay Checkout collects it.
 */

let client: Razorpay | null = null;
function rzp(): Razorpay {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new Error("Razorpay keys are not configured.");
  return (client ??= new Razorpay({ key_id, key_secret }));
}

export function hmacHex(secret: string, payload: string | Buffer): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Verifies the signature Razorpay Checkout hands to the browser after payment. */
export function verifyCheckoutSignature(
  providerOrderId: string,
  providerPaymentId: string,
  signature: string,
  secret = process.env.RAZORPAY_KEY_SECRET ?? "",
): boolean {
  if (!secret || !signature) return false;
  return safeEqualHex(hmacHex(secret, `${providerOrderId}|${providerPaymentId}`), signature);
}

/** Verifies a webhook delivery against the *raw* request body. */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
): boolean {
  if (!secret || !signature) return false;
  return safeEqualHex(hmacHex(secret, rawBody), signature);
}

export async function createRazorpayOrder(input: { amountMinor: number; receipt: string; notes?: Record<string, string> }) {
  const order = await rzp().orders.create({
    amount: input.amountMinor,
    currency: "INR",
    receipt: input.receipt.slice(0, 40),
    notes: input.notes,
  });
  return { id: order.id as string, amount: Number(order.amount) };
}

export async function fetchRazorpayPayment(paymentId: string) {
  return rzp().payments.fetch(paymentId);
}

export async function refundRazorpayPayment(paymentId: string, amountMinor: number, notes?: Record<string, string>) {
  const r = await rzp().payments.refund(paymentId, { amount: amountMinor, notes, speed: "normal" });
  return { id: r.id as string, status: r.status as string };
}
