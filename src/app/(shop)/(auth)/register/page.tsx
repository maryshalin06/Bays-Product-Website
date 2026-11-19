import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "../shell";
import { RegisterForm } from "../forms";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" intro="Track orders and check out faster." footer={<>Already have an account? <Link href="/login" className="font-bold text-forest underline">Sign in</Link></>}>
      <RegisterForm />
    </AuthShell>
  );
}
