import { z } from "zod";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/http";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export async function POST(req: Request) {
  if (!rateLimit(`newsletter:${clientIp(req)}`, 5, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again shortly." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 422 });

  const existing = await db.newsletterSubscriber.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    if (existing.unsubscribedAt) await db.newsletterSubscriber.update({ where: { id: existing.id }, data: { unsubscribedAt: null } });
    return NextResponse.json({ ok: true, status: "exists" });
  }
  await db.newsletterSubscriber.create({ data: { email: parsed.data.email, source: "footer" } });
  return NextResponse.json({ ok: true, status: "created" });
}
