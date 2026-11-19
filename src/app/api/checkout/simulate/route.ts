import { z } from "zod";
import crypto from "node:crypto";
import { fail, json, readJson } from "@/lib/http";
import { db } from "@/lib/db";
import { paymentMode } from "@/lib/env";
import { capturePayment, markPaymentFailed } from "@/lib/checkout";

const schema = z.object({ providerOrderId: z.string().startsWith("sim_order_"), outcome: z.enum(["success", "failure"]) });

/** DEVELOPMENT ONLY. Exercises the same capture path as the real webhook without a gateway. Unavailable in production. */
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production" || paymentMode() !== "simulated") return fail("Not found.", 404);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 422);
  const payment = await db.payment.findUnique({ where: { providerOrderId: parsed.data.providerOrderId }, include: { order: true } });
  if (!payment) return fail("Not found.", 404);
  if (parsed.data.outcome === "failure") {
    await markPaymentFailed(payment.providerOrderId, "Simulated failure");
    return json({ ok: false });
  }
  const out = await capturePayment({
    providerOrderId: payment.providerOrderId,
    providerPaymentId: `sim_pay_${crypto.randomBytes(8).toString("hex")}`,
    amountMinor: payment.amountMinor,
    method: "simulated",
    source: "simulated",
  });
  return json({ ok: out.status === "confirmed" || out.status === "already", orderNumber: payment.order.number, trackingToken: payment.order.trackingToken, outcome: out.status });
}
