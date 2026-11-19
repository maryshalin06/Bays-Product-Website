import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "../shell";
import { ForgotForm } from "../forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset your password" intro="We'll email you a link to choose a new one." footer={<Link href="/login" className="font-bold text-forest underline">Back to sign in</Link>}>
      <ForgotForm />
    </AuthShell>
  );
}
