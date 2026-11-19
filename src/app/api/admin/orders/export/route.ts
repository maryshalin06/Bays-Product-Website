import { db } from "@/lib/db";
import { assertPermission, ForbiddenError } from "@/lib/auth/guards";
import { fail } from "@/lib/http";
import { audit } from "@/lib/audit";

const csv = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  let user;
  try {
    user = await assertPermission("orders.export");
  } catch (e) {
    if (e instanceof ForbiddenError) return fail(e.message, 403);
    throw e;
  }
  const status = new URL(req.url).searchParams.get("status");
  const orders = await db.order.findMany({
    where: status === "unpaid" ? { status: "PENDING_PAYMENT" } : { status: { not: "PENDING_PAYMENT" } },
    orderBy: { createdAt: "desc" },
    take: 5000,
    include: { items: true },
  });
  const header = ["Order", "Placed (IST)", "Status", "Email", "Phone", "Name", "City", "State", "PIN", "Items", "Subtotal", "Discount", "Delivery", "GST incl.", "Total"];
  const rows = orders.map((o) => {
    const a = o.shippingAddress as Record<string, string>;
    return [
      o.number, (o.placedAt ?? o.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), o.status, o.email, o.phone, a.fullName, a.city, a.state, a.pincode,
      o.items.map((i) => `${i.productName} (${i.variantName}) x${i.quantity}`).join("; "),
      ...[o.subtotalMinor, o.discountMinor, o.shippingMinor, o.taxIncludedMinor, o.totalMinor].map((m) => (m / 100).toFixed(2)),
    ];
  });
  await audit({ actorId: user.id, action: "orders.export", entity: "Order", metadata: { count: rows.length } });
  const body = [header, ...rows].map((r) => r.map(csv).join(",")).join("\r\n");
  return new Response("﻿" + body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bays-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
