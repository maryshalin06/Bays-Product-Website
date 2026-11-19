import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { Wordmark } from "@/components/brand/Logo";
import { Notice, buttonStyles } from "@/components/shop/ui";
import { SetupForm } from "./SetupForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Store setup", robots: { index: false, follow: false } };

type Status = "no-db" | "db-error" | "done" | "no-token" | "ready";

async function status(): Promise<Status> {
  if (!process.env.DATABASE_URL) return "no-db";
  try {
    if (await db.user.count({ where: { role: "SUPER_ADMIN" } })) return "done";
  } catch {
    return "db-error";
  }
  return (process.env.SETUP_TOKEN?.length ?? 0) >= 12 ? "ready" : "no-token";
}

export default async function SetupPage() {
  const s = await status();
  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <div className="rounded-[var(--radius-card)] bg-white p-8 shadow-[var(--shadow-soft)]">
        <Wordmark className="text-4xl" decorative />
        <h1 className="mt-6 font-display text-3xl font-black text-forest">Store setup</h1>
        <div className="mt-6">
          {s === "done" && (
            <>
              <Notice tone="success">The store is set up and has an admin.</Notice>
              <Link href="/login?next=/admin" className={`${buttonStyles.primary} mt-4 w-full`}>Sign in to the admin</Link>
            </>
          )}
          {s === "no-db" && <Notice tone="error">No database is connected. Add DATABASE_URL in your hosting settings, then redeploy.</Notice>}
          {s === "db-error" && <Notice tone="error">The database can&apos;t be reached, or its tables haven&apos;t been created. Check DATABASE_URL, then redeploy so the tables are created.</Notice>}
          {s === "no-token" && <Notice tone="warn">Setup is locked. Add an environment variable named SETUP_TOKEN (any secret phrase, 12+ characters) in your hosting settings, redeploy, then reload this page.</Notice>}
          {s === "ready" && (
            <>
              <p className="mb-5 text-ink-soft">Create the first admin account. This page only works once; it locks itself after setup.</p>
              <SetupForm />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
