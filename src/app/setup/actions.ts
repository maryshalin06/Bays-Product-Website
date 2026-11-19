"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { emailSchema, passwordSchema } from "@/lib/validators";
import { hashPassword } from "@/lib/auth/password";
import { seedStore } from "@/lib/store-setup";

export type SetupState = { error?: string; name?: string; email?: string } | undefined;

const schema = z.object({
  token: z.string().min(1, "Enter the setup code."),
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: emailSchema,
  password: passwordSchema,
  demo: z.boolean(),
});

function sameSecret(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/**
 * One-time store setup: creates the first Super Admin and (optionally) the starting catalogue.
 * Only works while SETUP_TOKEN is set and no Super Admin exists yet.
 */
export async function runSetup(prev: SetupState, form: FormData): Promise<SetupState> {
  // Echo back the non-secret fields so the form keeps them after an error.
  const keep = { name: String(form.get("name") ?? "").slice(0, 80), email: String(form.get("email") ?? "").slice(0, 254) };
  const res = await setup(form);
  return res ? { ...keep, ...res } : prev;
}

async function setup(form: FormData): Promise<{ error: string } | undefined> {
  const expected = process.env.SETUP_TOKEN;
  if (!expected || expected.length < 12) return { error: "Setup isn't enabled. Add a SETUP_TOKEN (at least 12 characters) in your hosting settings and redeploy." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`setup:${ip}`, 5, 15 * 60_000)) return { error: "Too many attempts. Wait 15 minutes and try again." };

  const parsed = schema.safeParse({
    token: String(form.get("token") ?? ""),
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
    demo: form.get("demo") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { token, name, email, password, demo } = parsed.data;
  if (!sameSecret(token, expected)) return { error: "That setup code isn't right." };

  try {
    if (await db.user.count({ where: { role: "SUPER_ADMIN" } })) return { error: "The store is already set up. Sign in instead." };
    const passwordHash = await hashPassword(password);
    const admin = await db.user.upsert({
      where: { email },
      create: { email, name, role: "SUPER_ADMIN", passwordHash, emailVerified: new Date() },
      update: { name, role: "SUPER_ADMIN", passwordHash, isActive: true, failedLogins: 0, lockedUntil: null },
    });
    if (demo) await seedStore(db);
    await audit({ actorId: admin.id, action: "store.setup", entity: "User", entityId: admin.id, metadata: { demoCatalogue: demo }, ip });
  } catch (e) {
    console.error("[setup]", e);
    return { error: "Couldn't reach the database, or its tables don't exist yet. Check DATABASE_URL in your hosting settings, then redeploy." };
  }
  redirect("/login?next=/admin&setup=1");
}
