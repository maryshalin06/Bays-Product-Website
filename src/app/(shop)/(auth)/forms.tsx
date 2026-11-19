"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Field, Notice, buttonStyles, inputStyles } from "@/components/shop/ui";
import { loginAction } from "./actions";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {notice && <Notice tone="success">{notice}</Notice>}
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <input type="hidden" name="next" value={next ?? "/account"} />
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required className={inputStyles} />
      </Field>
      <Field label="Password" htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputStyles} />
      </Field>
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="font-bold text-forest underline">Forgot password?</Link>
      </div>
      <button type="submit" disabled={pending} className={`${buttonStyles.primary} w-full`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError(null);
    const { ok, data } = await postJson("/api/auth/register", f);
    setBusy(false);
    if (ok) router.push("/login?registered=1");
    else setError(data.error ?? "Couldn't create your account.");
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Full name" htmlFor="name"><input id="name" name="name" autoComplete="name" required className={inputStyles} /></Field>
      <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" autoComplete="email" required className={inputStyles} /></Field>
      <Field label="Mobile (optional)" htmlFor="phone"><input id="phone" name="phone" type="tel" autoComplete="tel-national" className={inputStyles} /></Field>
      <Field label="Password" htmlFor="password" hint="At least 8 characters, with a letter and a number.">
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputStyles} />
      </Field>
      <button type="submit" disabled={busy} className={`${buttonStyles.primary} w-full`}>{busy ? "Creating account…" : "Create account"}</button>
    </form>
  );
}

export function ForgotForm() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { ok, data } = await postJson("/api/auth/forgot", { email: new FormData(e.currentTarget).get("email") });
    if (ok) setDone(true);
    else setError(data.error ?? "Something went wrong.");
  }
  if (done) return <Notice tone="success">If an account exists for that email, we&apos;ve sent a reset link. It&apos;s valid for one hour.</Notice>;
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" autoComplete="email" required className={inputStyles} /></Field>
      <button type="submit" className={`${buttonStyles.primary} w-full`}>Send reset link</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { ok, data } = await postJson("/api/auth/reset", { token, password: new FormData(e.currentTarget).get("password") });
    if (ok) router.push("/login?reset=1");
    else setError(data.error ?? "Couldn't reset your password.");
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="New password" htmlFor="password" hint="At least 8 characters, with a letter and a number.">
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputStyles} />
      </Field>
      <button type="submit" className={`${buttonStyles.primary} w-full`}>Set new password</button>
    </form>
  );
}
