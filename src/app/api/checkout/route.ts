import { fail, json, readJson, clientIp, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validators";
import { attachPayment, cancelOrder, CheckoutError, createPendingOrder, expireStaleOrders } from "@/lib/checkout";
import { getCurrentUser } from "@/lib/auth/guards";
import { paymentMode } from "@/lib/env";
import { createRazorpayOrder } from "@/lib/payments/razorpay";
import { getSettings } from "@/lib/settings";
import crypto from "node:crypto";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (!rateLimit(`checkout:${clientIp(req)}`, 15, 10 * 60_000)) return fail("Too many attempts. Please wait a few minutes.", 429);

  const mode = paymentMode();
  if (mode === "disabled") {
    return fail("Online payments aren't configured yet. Please check back soon.", 503, { code: "PAYMENTS_DISABLED" });
  }

  const parsed = checkoutSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Please check your details.", 422, { fields: parsed.error.flatten().fieldErrors });
  }
  const user = await getCurrentUser();
  const settings = await getSettings();
  if (!user && !settings.features.guestCheckout) return fail("Please sign in to check out.", 401);

  // Release stock held by abandoned (unpaid > 30 min) orders before reserving more.
  // The daily cron is a backstop; this keeps stock accurate on plans without frequent crons.
  await expireStaleOrders(30).catch((e) => console.error("[checkout] expire stale failed", e));

  try {
    const { order } = await createPendingOrder({
      lines: parsed.data.lines,
      email: parsed.data.email,
      phone: parsed.data.phone,
      address: parsed.data.address,
      discountCode: parsed.data.discountCode || undefined,
      note: parsed.data.note || undefined,
      userId: user?.id,
    });

    try {
      const providerOrderId =
        mode === "simulated"
          ? `sim_order_${crypto.randomBytes(8).toString("hex")}`
          : (await createRazorpayOrder({ amountMinor: order.totalMinor, receipt: order.number, notes: { orderNumber: order.number } })).id;
      await attachPayment(order.id, providerOrderId, order.totalMinor);
      return json({
        mode,
        orderNumber: order.number,
        trackingToken: order.trackingToken,
        amountMinor: order.totalMinor,
        providerOrderId,
        keyId: mode === "razorpay" ? process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID : undefined,
        prefill: { name: parsed.data.address.fullName, email: parsed.data.email, contact: parsed.data.phone ?? parsed.data.address.phone },
      });
    } catch (err) {
      // Provider failure: don't leave stock reserved for an order that can't be paid.
      console.error("[checkout] payment provider error", err);
      await cancelOrder(order.id, { reason: "Payment provider error" }).catch(() => undefined);
      return fail("We couldn't start the payment. Please try again.", 502);
    }
  } catch (err) {
    if (err instanceof CheckoutError) {
      return fail(err.message, err.code === "OUT_OF_STOCK" || err.code === "CART_INVALID" ? 409 : 422, { code: err.code, issues: err.details });
    }
    console.error("[checkout] unexpected", err);
    return fail("Something went wrong. Please try again.", 500);
  }
}
