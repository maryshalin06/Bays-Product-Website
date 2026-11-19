import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { formatPaise } from "@/lib/format";
import { isDemoStore, paymentMode } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { ORDER_STATUS_LABEL, STATUS_TONE } from "@/lib/orders";
import { AdminHeader, Badge, Card, td, th } from "./ui";

export default async function Dashboard() {
  await requirePermission("dashboard.view");
  // Server component rendered per request (force-dynamic), so reading the clock here is intended.
  // eslint-disable-next-line react-hooks/purity
  const since = new Date(Date.now() - 30 * 24 * 3600_000);
  const today = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T00:00:00+05:30");
  const paidStatuses = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const;

  const [todayAgg, monthAgg, toShip, refundsDue, recent, inventory, demoCount, settings, areas] = await Promise.all([
    db.order.aggregate({ where: { placedAt: { gte: today }, status: { in: [...paidStatuses] } }, _sum: { totalMinor: true }, _count: true }),
    db.order.aggregate({ where: { placedAt: { gte: since }, status: { in: [...paidStatuses] } }, _sum: { totalMinor: true }, _count: true }),
    db.order.count({ where: { status: { in: ["PLACED", "CONFIRMED", "PACKED"] } } }),
    db.refund.count({ where: { status: { in: ["REQUESTED", "APPROVED", "FAILED"] } } }),
    db.order.findMany({ where: { status: { not: "PENDING_PAYMENT" } }, orderBy: { createdAt: "desc" }, take: 8 }),
    db.inventory.findMany({ include: { variant: { include: { product: { select: { id: true, name: true, status: true } } } } } }),
    db.product.count({ where: { isDemo: true, status: "PUBLISHED" } }),
    getSettings(),
    db.serviceArea.count({ where: { isActive: true } }),
  ]);
  const low = inventory
    .filter((i) => i.variant.product.status === "PUBLISHED" && i.onHand - i.reserved <= i.lowStockThreshold)
    .sort((a, b) => a.onHand - a.reserved - (b.onHand - b.reserved))
    .slice(0, 8);

  const setup = [
    isDemoStore() && { text: "Demo store mode is on (DEMO_STORE). Remove it in your hosting settings before taking real orders.", href: "/admin/settings" },
    paymentMode() !== "razorpay" && { text: paymentMode() === "simulated" ? "Payments are simulated. Add Razorpay keys to take real payments." : "Online payments are off. Add Razorpay keys to take payments.", href: "/admin/settings" },
    !settings.business.legalName && { text: "Add your legal business name, GSTIN, FSSAI and contact details.", href: "/admin/settings" },
    demoCount > 0 && { text: `${demoCount} demo product${demoCount === 1 ? " is" : "s are"} still published. Replace with real products.`, href: "/admin/products" },
    areas === 0 && { text: "No delivery PIN codes are set, so nobody can check out.", href: "/admin/delivery" },
  ].filter(Boolean) as { text: string; href: string }[];

  const stats = [
    { label: "Orders today", value: String(todayAgg._count) },
    { label: "Sales today", value: formatPaise(todayAgg._sum.totalMinor ?? 0) },
    { label: "Sales, last 30 days", value: formatPaise(monthAgg._sum.totalMinor ?? 0) },
    { label: "Waiting to ship", value: String(toShip), href: "/admin/orders?status=open" },
  ];

  return (
    <>
      <AdminHeader title="Dashboard" />
      {setup.length > 0 && (
        <Card title="Before you go live" className="mb-6 border-turmeric bg-turmeric/10">
          <ul className="space-y-2 text-sm">
            {setup.map((s) => (
              <li key={s.text} className="flex items-start gap-2">
                <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-chilli" />
                <Link href={s.href} className="hover:underline">{s.text}</Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">{s.label}</p>
              <p className="mt-2 font-display text-3xl font-black text-forest">{s.value}</p>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm hover:border-forest/40">{body}</Link>
          ) : (
            <div key={s.label} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">{body}</div>
          );
        })}
      </div>
      {refundsDue > 0 && (
        <Card className="mb-6 border-chilli/30">
          <Link href="/admin/orders?status=refunds" className="font-bold text-chilli hover:underline">{refundsDue} refund{refundsDue === 1 ? "" : "s"} need attention →</Link>
        </Card>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-sm font-bold text-forest underline">All orders</Link>} className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-forest/10"><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Status</th><th className={`${th} text-right`}>Total</th></tr></thead>
            <tbody>
              {recent.length === 0 && <tr><td className={td} colSpan={4}>No orders yet.</td></tr>}
              {recent.map((o) => (
                <tr key={o.id} className="border-b border-forest/5 last:border-0">
                  <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold text-forest hover:underline">{o.number}</Link></td>
                  <td className={td}>{o.email}</td>
                  <td className={td}><Badge className={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                  <td className={`${td} text-right font-semibold`}>{formatPaise(o.totalMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Low stock">
          {low.length === 0 ? (
            <p className="text-sm text-ink-soft">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-forest/10 text-sm">
              {low.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-2">
                  <Link href={`/admin/products/${i.variant.product.id}`} className="hover:underline">{i.variant.product.name} · {i.variant.name}</Link>
                  <span className={i.onHand - i.reserved <= 0 ? "font-bold text-chilli" : "font-bold text-forest"}>{i.onHand - i.reserved} left</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
