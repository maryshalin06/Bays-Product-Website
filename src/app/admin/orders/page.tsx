import Link from "next/link";
import { Download } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { formatPaise } from "@/lib/format";
import { ORDER_STATUS_LABEL, STATUS_TONE } from "@/lib/orders";
import type { Prisma } from "@/generated/prisma/client";
import { AdminHeader, Badge, Card, btn, td, th } from "../ui";
import { cn } from "@/lib/cn";

const FILTERS: { key: string; label: string; where: Prisma.OrderWhereInput }[] = [
  { key: "open", label: "To fulfil", where: { status: { in: ["PLACED", "CONFIRMED", "PACKED"] } } },
  { key: "shipped", label: "Shipped", where: { status: "SHIPPED" } },
  { key: "done", label: "Delivered", where: { status: "DELIVERED" } },
  { key: "cancelled", label: "Cancelled", where: { status: "CANCELLED" } },
  { key: "returns", label: "Returns", where: { status: { in: ["RETURN_REQUESTED", "RETURNED"] } } },
  { key: "refunds", label: "Refunds due", where: { refunds: { some: { status: { in: ["REQUESTED", "APPROVED", "FAILED"] } } } } },
  { key: "all", label: "All paid", where: { status: { not: "PENDING_PAYMENT" } } },
  { key: "unpaid", label: "Unpaid", where: { status: "PENDING_PAYMENT" } },
];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const user = await requirePermission("orders.read");
  const { status = "open", q } = await searchParams;
  const filter = FILTERS.find((f) => f.key === status) ?? FILTERS[0];
  const needle = q?.trim();
  const orders = await db.order.findMany({
    where: {
      ...filter.where,
      ...(needle ? { OR: [{ number: { contains: needle, mode: "insensitive" } }, { email: { contains: needle, mode: "insensitive" } }, { phone: { contains: needle } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { _count: { select: { items: true } } },
  });

  return (
    <>
      <AdminHeader
        title="Orders"
        actions={can(user.role, "orders.export") ? <a href={`/api/admin/orders/export?status=${filter.key}`} className={btn.secondary}><Download aria-hidden className="h-4 w-4" /> Export CSV</a> : undefined}
      />
      <nav aria-label="Order filters" className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <Link key={f.key} href={`/admin/orders?status=${f.key}`} aria-current={f.key === filter.key ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold", f.key === filter.key ? "bg-forest text-cream" : "bg-white text-forest hover:bg-forest/10")}>
            {f.label}
          </Link>
        ))}
      </nav>
      <form className="mb-4 flex gap-2">
        <input type="hidden" name="status" value={filter.key} />
        <input name="q" defaultValue={q} placeholder="Order no., email or phone" aria-label="Search orders" className="h-10 w-72 rounded-lg border border-forest/20 bg-white px-3 text-sm" />
        <button className={btn.secondary}>Search</button>
      </form>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-forest/10"><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Customer</th><th className={th}>Items</th><th className={th}>Status</th><th className={`${th} text-right`}>Total</th></tr></thead>
          <tbody>
            {orders.map((o) => {
              const a = o.shippingAddress as { fullName?: string; city?: string };
              return (
                <tr key={o.id} className="border-b border-forest/5 last:border-0 hover:bg-cream/50">
                  <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold text-forest hover:underline">{o.number}</Link></td>
                  <td className={td}>{o.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</td>
                  <td className={td}>{a.fullName}<br /><span className="text-xs text-ink-soft">{a.city} · {o.email}</span></td>
                  <td className={td}>{o._count.items}</td>
                  <td className={td}><Badge className={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                  <td className={`${td} text-right font-semibold`}>{formatPaise(o.totalMinor)}</td>
                </tr>
              );
            })}
            {orders.length === 0 && <tr><td className={td} colSpan={6}>No orders here.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  );
}
