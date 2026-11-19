import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "../shell";
import { ResetForm } from "../forms";
import { Notice } from "@/components/shop/ui";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Choose a new password">
      {token ? <ResetForm token={token} /> : <Notice tone="error">This link is missing its token. <Link href="/forgot-password" className="underline">Request a new one</Link>.</Notice>}
    </AuthShell>
  );
}
