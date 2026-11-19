import crypto from "node:crypto";
import { z } from "zod";
import { fail, json, readJson, clientIp, sameOrigin } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { phoneSchema } from "@/lib/validators";
import { sha256 } from "@/lib/auth/password";
import { sendSms } from "@/lib/mail";
import { flags } from "@/lib/env";

export async function POST(req: Request) {
  if (!flags.phoneOtpEnabled()) return fail("Phone sign-in isn't available.", 404);
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const parsed = z.object({ phone: phoneSchema }).safeParse(await readJson(req));
  if (!parsed.success) return fail("Enter a valid 10-digit mobile number.", 422);
  const { phone } = parsed.data;
  if (!rateLimit(`otp-ip:${clientIp(req)}`, 10, 60 * 60_000) || !rateLimit(`otp-phone:${phone}`, 3, 10 * 60_000)) {
    return fail("Too many codes requested. Please wait a few minutes.", 429);
  }
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await db.phoneOtp.create({ data: { phone, codeHash: sha256(`${phone}:${code}`), expiresAt: new Date(Date.now() + 5 * 60_000) } });
  try {
    await sendSms(phone, `${code} is your Bay's verification code. It expires in 5 minutes.`);
  } catch (err) {
    console.error("[otp] sms failed", err);
    return fail("We couldn't send the code right now.", 503);
  }
  return json({ ok: true });
}
