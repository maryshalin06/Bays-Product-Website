import { z } from "zod";
import { fail, json, readJson, clientIp, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/validators";
import { randomToken, sha256 } from "@/lib/auth/password";
import { sendMail } from "@/lib/mail";
import { siteUrl } from "@/lib/env";

const schema = z.object({ email: emailSchema });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const ip = clientIp(req);
  if (!rateLimit(`forgot:${ip}`, 5, 15 * 60_000)) return fail("Too many requests. Try again in a few minutes.", 429);
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Enter a valid email address.", 422);
  const { email } = parsed.data;
  if (!rateLimit(`forgot-email:${email}`, 3, 60 * 60_000)) return json({ ok: true });

  const user = await db.user.findUnique({ where: { email } });
  if (user && user.isActive && user.passwordHash !== null) {
    const token = randomToken();
    await db.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60_000) } });
    const link = `${siteUrl()}/reset-password?token=${token}`;
    try {
      await sendMail({ to: email, subject: "Reset your Bay's password", text: `Use this link within an hour to choose a new password:\n\n${link}\n\nIf you didn't ask for this, you can ignore this email.` });
    } catch (err) {
      console.error("[forgot] mail failed", err);
    }
  }
  // Same response whether or not the account exists (prevents account enumeration).
  return json({ ok: true });
}
