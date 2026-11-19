import { z } from "zod";
import { fail, json, readJson, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";

const schema = z.object({ number: z.string().trim().toUpperCase().max(40), email: z.string().trim().toLowerCase().email() });

/** Guest order lookup: requires BOTH the order number and the email used at checkout. */
export async function POST(req: Request) {
  if (!rateLimit(`track:${clientIp(req)}`, 15, 15 * 60_000)) return fail("Too many lookups. Try again shortly.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Enter your order number and email.", 422);
  const order = await db.order.findUnique({ where: { number: parsed.data.number }, select: { trackingToken: true, email: true } });
  if (!order || order.email.toLowerCase() !== parsed.data.email) return fail("We couldn't find an order with those details.", 404);
  return json({ token: order.trackingToken });
}
