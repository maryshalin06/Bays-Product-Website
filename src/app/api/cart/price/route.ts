import { z } from "zod";
import { fail, json, readJson, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { cartLinesSchema, PINCODE_RE } from "@/lib/validators";
import { priceCart } from "@/lib/checkout";
import { getCurrentUser } from "@/lib/auth/guards";

const schema = z.object({
  lines: cartLinesSchema,
  code: z.string().trim().max(40).optional(),
  pincode: z.string().regex(PINCODE_RE).optional(),
});

/** Authoritative cart pricing: stock, availability, discount, shipping and GST all come from the database. */
export async function POST(req: Request) {
  if (!rateLimit(`price:${clientIp(req)}`, 120, 60_000)) return fail("Too many requests.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid cart.", 422);
  const user = await getCurrentUser();
  const priced = await priceCart(parsed.data.lines, { code: parsed.data.code, pincode: parsed.data.pincode, userId: user?.id });
  return json(priced);
}
