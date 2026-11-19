import { db } from "@/lib/db";
import { json, fail } from "@/lib/http";
import { capturePayment, markPaymentFailed } from "@/lib/checkout";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

interface RzpEvent {
  event: string;
  payload?: {
    payment?: { entity?: { id: string; order_id?: string; amount: number; method?: string; error_description?: string } };
    refund?: { entity?: { id: string; status: string } };
  };
}

/**
 * Razorpay webhook: the authoritative source of payment status.
 * 1. Verify the HMAC signature over the RAW body.  2. De-duplicate by event id.  3. Apply idempotently.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) return fail("Invalid signature.", 400);

  let evt: RzpEvent;
  try {
    evt = JSON.parse(raw);
  } catch {
    return fail("Bad payload.", 400);
  }

  const eventId = req.headers.get("x-razorpay-event-id");
  if (eventId) {
    try {
      await db.webhookEvent.create({ data: { id: eventId, provider: "razorpay", type: evt.event } });
    } catch {
      return json({ ok: true, duplicate: true }); // already processed
    }
  }

  const pay = evt.payload?.payment?.entity;
  switch (evt.event) {
    case "payment.captured":
    case "order.paid":
      if (pay?.order_id) {
        await capturePayment({ providerOrderId: pay.order_id, providerPaymentId: pay.id, amountMinor: pay.amount, method: pay.method, source: "webhook" });
      }
      break;
    case "payment.failed":
      if (pay?.order_id) await markPaymentFailed(pay.order_id, pay.error_description ?? "Payment failed");
      break;
    case "refund.processed": {
      const rid = evt.payload?.refund?.entity?.id;
      if (rid) await db.refund.updateMany({ where: { providerRefundId: rid, status: { not: "PROCESSED" } }, data: { status: "PROCESSED" } });
      break;
    }
    default:
      break; // acknowledge events we don't act on
  }
  return json({ ok: true });
}
