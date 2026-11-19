import { z } from "zod";
import { fail, json, readJson, clientIp, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { passwordSchema } from "@/lib/validators";
import { hashPassword, sha256 } from "@/lib/auth/password";

const schema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (!rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000)) return fail("Too many attempts.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request.", 422);

  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(parsed.data.token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) return fail("This reset link is invalid or has expired. Request a new one.", 400);

  const claimed = await db.passwordResetToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count !== 1) return fail("This reset link has already been used.", 400);

  await db.$transaction([
    db.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(parsed.data.password), failedLogins: 0, lockedUntil: null } }),
    db.passwordResetToken.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  return json({ ok: true });
}
