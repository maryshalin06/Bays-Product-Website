"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

/** Only allow same-site relative redirects after sign-in. */
function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export async function loginAction(_prev: { error?: string } | undefined, form: FormData) {
  try {
    await signIn("credentials", {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      redirectTo: safeNext(form.get("next")),
    });
  } catch (e) {
    if (e instanceof AuthError) return { error: "That email and password don't match. Check them and try again." };
    throw e; // redirect
  }
  return {};
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}
