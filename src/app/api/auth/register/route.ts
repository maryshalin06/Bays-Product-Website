import { z } from "zod";
import { fail, json, readJson, clientIp, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { emailSchema, passwordSchema, phoneSchema } from "@/lib/validators";
import { hashPassword } from "@/lib/auth/password";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordSchema,
  phone: phoneSchema.optional().or(z.literal("").transform(() => undefined)),
});

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (!rateLimit(`register:${clientIp(req)}`, 8, 60 * 60_000)) return fail("Too many sign-ups from this network. Try again later.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your details.", 422, { fields: parsed.error.flatten().fieldErrors });
  const { name, email, password, phone } = parsed.data;

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return fail("An account with this email already exists. Try signing in instead.", 409);
  if (phone && (await db.user.findUnique({ where: { phone }, select: { id: true } }))) return fail("That phone number is already linked to an account.", 409);

  // Role is never accepted from the client: new accounts are always customers.
  await db.user.create({ data: { name, email, phone: phone ?? null, passwordHash: await hashPassword(password), role: "CUSTOMER" } });
  return json({ ok: true }, 201);
}
