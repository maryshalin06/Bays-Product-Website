import { fail, json } from "@/lib/http";
import { expireStaleOrders } from "@/lib/checkout";
import { safeEqualHex } from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

/** Scheduled job (Vercel Cron): cancels unpaid orders and releases their reserved stock. Protected by CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !safeEqualHex(supplied, secret)) return fail("Unauthorized.", 401);
  return json({ released: await expireStaleOrders(30) });
}
