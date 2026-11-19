import { z } from "zod";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/guards";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return json({ slugs: [] });
  const rows = await db.wishlistItem.findMany({ where: { userId: user.id, product: { status: "PUBLISHED" } }, include: { product: { select: { slug: true } } } });
  return json({ slugs: rows.map((r) => r.product.slug) });
}

const schema = z.object({ slug: z.string().min(1).max(120), saved: z.boolean() });

export async function PUT(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to save items.", 401);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid request.", 422);
  const product = await db.product.findFirst({ where: { slug: parsed.data.slug, status: "PUBLISHED" }, select: { id: true } });
  if (!product) return fail("Product not found.", 404);
  if (parsed.data.saved) {
    await db.wishlistItem.upsert({ where: { userId_productId: { userId: user.id, productId: product.id } }, create: { userId: user.id, productId: product.id }, update: {} });
  } else {
    await db.wishlistItem.deleteMany({ where: { userId: user.id, productId: product.id } });
  }
  return json({ ok: true });
}
