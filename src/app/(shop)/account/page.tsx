import type { Metadata } from "next";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";
import { isStaffRole } from "@/lib/rbac";
import { formatPaise } from "@/lib/format";
import { ORDER_STATUS_LABEL, STATUS_TONE } from "@/lib/orders";
import { Container, PageTitle, buttonStyles } from "@/components/shop/ui";
import { logoutAction } from "../(auth)/actions";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const orders = await db.order.findMany({
    where: { userId: user.id, status: { not: "PENDING_PAYMENT" } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { _count: { select: { items: true } } },
  });

  return (
    <Container className="max-w-4xl">
      <PageTitle eyebrow="My account" title={`Hello${user.name ? `, ${user.name.split(" ")[0]}` : ""}`} intro={user.email} />
      <div className="mb-8 flex flex-wrap gap-3">
        <Link href="/wishlist" className={buttonStyles.outline}>Wishlist</Link>
        {isStaffRole(user.role) && <Link href="/admin" className={buttonStyles.accent}>Open store admin</Link>}
        <form action={logoutAction}>
          <button type="submit" className={buttonStyles.outline}><LogOut aria-hidden className="h-4 w-4" /> Sign out</button>
        </form>
      </div>

      <h2 className="mb-4 font-display text-2xl font-extrabold text-forest">Your orders</h2>
      {orders.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-forest/25 bg-white/60 p-10 text-center">
          <p className="font-display text-xl font-extrabold text-forest">No orders yet</p>
          <Link href="/shop" className={cn(buttonStyles.primary, "mt-4")}>Start shopping</Link>
        </div>
      ) : (
        <ul className="divide-y divide-forest/10 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-soft)]">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/order/${o.trackingToken}`} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 hover:bg-cream/60">
                <div>
                  <p className="font-bold text-forest">{o.number}</p>
                  <p className="text-sm text-ink-soft">
                    {(o.placedAt ?? o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })} · {o._count.items} item{o._count.items === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_TONE[o.status])}>{ORDER_STATUS_LABEL[o.status]}</span>
                  <span className="font-bold">{formatPaise(o.totalMinor)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
