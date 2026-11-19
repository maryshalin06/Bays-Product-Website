import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/guards";
import { cartLinesSchema } from "@/lib/validators";

/**
 * Persists the cart for signed-in customers so it follows them across devices.
 * Guests keep their cart in the browser. PUT merges local + server lines (max quantity wins).
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return json({ lines: [] });
  const cart = await db.cart.findFirst({ where: { userId: user.id }, include: { items: true }, orderBy: { updatedAt: "desc" } });
  return json({ lines: (cart?.items ?? []).map((i) => ({ variantId: i.variantId, quantity: i.quantity })) });
}

export async function PUT(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to sync your cart.", 401);
  const parsed = z.object({ lines: cartLinesSchema, replace: z.boolean().optional() }).safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid cart.", 422);

  const existing = await db.cart.findFirst({ where: { userId: user.id }, include: { items: true } });
  const cart = existing ?? (await db.cart.create({ data: { userId: user.id }, include: { items: true } }));
  const wanted = new Map<string, number>();
  if (!parsed.data.replace) for (const i of cart.items) wanted.set(i.variantId, i.quantity);
  for (const l of parsed.data.lines) wanted.set(l.variantId, Math.max(wanted.get(l.variantId) ?? 0, l.quantity));

  // Keep only variants that still exist.
  const valid = new Set((await db.productVariant.findMany({ where: { id: { in: [...wanted.keys()] }, isActive: true }, select: { id: true } })).map((v) => v.id));
  await db.$transaction([
    db.cartItem.deleteMany({ where: { cartId: cart.id } }),
    db.cartItem.createMany({ data: [...wanted].filter(([id]) => valid.has(id)).map(([variantId, quantity]) => ({ cartId: cart.id, variantId, quantity: Math.min(quantity, 50) })) }),
  ]);
  const lines = [...wanted].filter(([id]) => valid.has(id)).map(([variantId, quantity]) => ({ variantId, quantity }));
  return json({ lines });
}
