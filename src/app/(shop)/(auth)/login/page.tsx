import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { AuthShell } from "../shell";
import { LoginForm } from "../forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; registered?: string; reset?: string; setup?: string }> }) {
  const sp = await searchParams;
  if (await getCurrentUser()) redirect(sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account");
  const notice = sp.setup ? "Store set up. Sign in with the admin email and password you just chose." : sp.registered ? "Account created — sign in to continue." : sp.reset ? "Password updated — sign in with your new password." : undefined;
  return (
    <AuthShell title="Welcome back" intro="Sign in to see your orders and saved items." footer={<>New to Bay&apos;s? <Link href="/register" className="font-bold text-forest underline">Create an account</Link></>}>
      <LoginForm next={sp.next} notice={notice} />
    </AuthShell>
  );
}
