import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { verifyPassword, sha256 } from "@/lib/auth/password";
import { emailSchema, phoneSchema } from "@/lib/validators";
import { flags } from "@/lib/env";
import { safeEqualHex } from "@/lib/payments/razorpay";

const MAX_FAILED = 8;
const LOCK_MINUTES = 15;

const credentialsSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
const otpSchema = z.object({ phone: phoneSchema, code: z.string().regex(/^\d{6}$/) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email and password",
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        if (!rateLimit(`login:${email}`, 10, 15 * 60_000)) return null;

        const user = await db.user.findUnique({ where: { email } });
        if (user?.lockedUntil && user.lockedUntil > new Date()) return null;
        const ok = await verifyPassword(password, user?.passwordHash);
        if (!user || !ok || !user.isActive) {
          if (user) {
            const failed = user.failedLogins + 1;
            await db.user.update({
              where: { id: user.id },
              data: { failedLogins: failed, lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
            });
          }
          return null;
        }
        if (user.failedLogins || user.lockedUntil) {
          await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
        }
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
    ...(flags.phoneOtpEnabled()
      ? [
          Credentials({
            id: "phone-otp",
            name: "Phone OTP",
            credentials: { phone: {}, code: {} },
            async authorize(raw) {
              const parsed = otpSchema.safeParse(raw);
              if (!parsed.success) return null;
              const { phone, code } = parsed.data;
              const otp = await db.phoneOtp.findFirst({
                where: { phone, consumed: false, expiresAt: { gt: new Date() } },
                orderBy: { createdAt: "desc" },
              });
              if (!otp || otp.attempts >= 5) return null;
              const match = safeEqualHex(sha256(`${phone}:${code}`), otp.codeHash);
              if (!match) {
                await db.phoneOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
                return null;
              }
              // consume atomically so a code can't be reused
              const claimed = await db.phoneOtp.updateMany({ where: { id: otp.id, consumed: false }, data: { consumed: true } });
              if (claimed.count !== 1) return null;
              const user =
                (await db.user.findUnique({ where: { phone } })) ??
                (await db.user.create({ data: { phone, email: `p${phone}@phone-login.invalid`, emailVerified: new Date() } }));
              if (!user.isActive) return null;
              return { id: user.id, email: user.email, name: user.name };
            },
          }),
        ]
      : []),
    ...(flags.googleEnabled()
      ? [Google({ clientId: process.env.AUTH_GOOGLE_ID!, clientSecret: process.env.AUTH_GOOGLE_SECRET! })]
      : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      if (!profile?.email || profile.email_verified !== true) return false;
      const email = profile.email.toLowerCase();
      const existing = await db.user.findUnique({ where: { email } });
      if (existing && !existing.isActive) return false;
      const user =
        existing ??
        (await db.user.create({ data: { email, name: profile.name ?? null, image: (profile.picture as string | undefined) ?? null, emailVerified: new Date() } }));
      await db.account.upsert({
        where: { provider_providerAccountId: { provider: "google", providerAccountId: account.providerAccountId } },
        create: { userId: user.id, type: "oidc", provider: "google", providerAccountId: account.providerAccountId },
        update: {},
      });
      return true;
    },
    async jwt({ token, user, account }) {
      if (user?.id) token.uid = user.id;
      if (account?.provider === "google" && token.email) {
        const u = await db.user.findUnique({ where: { email: token.email.toLowerCase() }, select: { id: true } });
        if (u) token.uid = u.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});
