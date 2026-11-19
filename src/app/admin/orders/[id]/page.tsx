import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { formatPaise } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { gstBreakdown } from "@/lib/pricing";
import { ORDER_STATUS_LABEL, STATUS_TONE, type ShippingAddress } from "@/lib/orders";
import { AdminHeader, Badge, Card, td, th } from "../../ui";
import { NoteForm, RefundButton, StatusControls } from "./OrderControls";

const NEXT: Record<string, ("CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "RETURN_REQUESTED" | "RETURNED")[]> = {
  PLACED: ["CONFIRMED", "PACKED", "SHIPPED"],
  CONFIRMED: ["PACKED", "SHIPPED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  RETURN_REQUESTED: ["RETURNED"],
};
const dt = (d: Date) => d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("orders.read");
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      shipments: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" } },
      user: { select: { name: true, email: true } },
    },
  });
  if (!order) notFound();
  const { business } = await getSettings();
  const a = order.shippingAddress as unknown as ShippingAddress;
  const gst = gstBreakdown(order.taxIncludedMinor, business.state, order.placeOfSupplyState ?? a.state);
  const canWrite = can(user.role, "orders.write");
  const canRefund = can(user.role, "orders.refund");

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/orders" className="font-bold text-forest hover:underline">← Orders</Link></p>
      <AdminHeader
        title={order.number}
        intro={<>Created {dt(order.createdAt)}{order.placedAt && <> · Paid {dt(order.placedAt)}</>}</>}
        actions={<Badge className={`${STATUS_TONE[order.status]} px-4 py-2 text-sm`}>{ORDER_STATUS_LABEL[order.status]}</Badge>}
      />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {canWrite && order.status !== "PENDING_PAYMENT" && (
            <Card title="Fulfilment">
              <StatusControls key={order.status} orderId={order.id} next={NEXT[order.status] ?? []} canCancel={["PLACED", "CONFIRMED", "PACKED"].includes(order.status)} />
            </Card>
          )}
          {order.status === "PENDING_PAYMENT" && (
            <Card><p className="text-sm text-ink-soft">The customer hasn&apos;t completed payment. Unpaid orders are cancelled automatically after 30 minutes and their stock released.</p></Card>
          )}
          <Card title="Items" className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-forest/10"><th className={th}>Product</th><th className={th}>SKU</th><th className={th}>Qty</th><th className={`${th} text-right`}>Price</th><th className={`${th} text-right`}>Total</th></tr></thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.id} className="border-b border-forest/5">
                    <td className={td}><strong>{i.productName}</strong><br /><span className="text-ink-soft">{i.variantName} · GST {i.gstRateBps / 100}%</span></td>
                    <td className={td}>{i.sku}</td>
                    <td className={td}>{i.quantity}</td>
                    <td className={`${td} text-right`}>{formatPaise(i.unitPriceMinor)}</td>
                    <td className={`${td} text-right font-semibold`}>{formatPaise(i.lineTotalMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(order.subtotalMinor)}</dd></div>
              {order.discountMinor > 0 && <div className="flex justify-between"><dt>Discount ({order.discountCode})</dt><dd>−{formatPaise(order.discountMinor)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{formatPaise(order.shippingMinor)}</dd></div>
              <div className="flex justify-between border-t border-forest/10 pt-1 text-base font-bold"><dt>Total</dt><dd>{formatPaise(order.totalMinor)}</dd></div>
              <div className="flex justify-between text-xs text-ink-soft"><dt>GST included</dt><dd>{formatPaise(order.taxIncludedMinor)}</dd></div>
              {gst.igst > 0 ? (
                <div className="flex justify-between text-xs text-ink-soft"><dt>IGST</dt><dd>{formatPaise(gst.igst)}</dd></div>
              ) : (
                <div className="flex justify-between text-xs text-ink-soft"><dt>CGST + SGST</dt><dd>{formatPaise(gst.cgst)} + {formatPaise(gst.sgst)}</dd></div>
              )}
            </dl>
          </Card>
          <Card title="Payments & refunds" className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-forest/10"><th className={th}>Type</th><th className={th}>Reference</th><th className={th}>Status</th><th className={`${th} text-right`}>Amount</th><th className={th}></th></tr></thead>
              <tbody>
                {order.payments.map((p) => (
                  <tr key={p.id} className="border-b border-forest/5">
                    <td className={td}>Payment ({p.provider}{p.method ? `, ${p.method}` : ""})</td>
                    <td className={`${td} font-mono text-xs`}>{p.providerPaymentId ?? p.providerOrderId}</td>
                    <td className={td}>{p.status.toLowerCase().replace("_", " ")}{p.failureReason && <span className="block text-xs text-chilli">{p.failureReason}</span>}</td>
                    <td className={`${td} text-right`}>{formatPaise(p.amountMinor)}</td>
                    <td className={td}></td>
                  </tr>
                ))}
                {order.refunds.map((r) => (
                  <tr key={r.id} className="border-b border-forest/5">
                    <td className={td}>Refund<span className="block text-xs text-ink-soft">{r.reason}</span></td>
                    <td className={`${td} font-mono text-xs`}>{r.providerRefundId ?? "—"}</td>
                    <td className={td}><span className={r.status === "FAILED" ? "font-bold text-chilli" : ""}>{r.status.toLowerCase()}</span></td>
                    <td className={`${td} text-right`}>{formatPaise(r.amountMinor)}</td>
                    <td className={td}>{canRefund && ["REQUESTED", "APPROVED", "FAILED"].includes(r.status) && <RefundButton refundId={r.id} failed={r.status === "FAILED"} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Customer">
            <p className="text-sm"><a href={`mailto:${order.email}`} className="font-bold text-forest underline">{order.email}</a>{order.phone && <><br /><a href={`tel:+91${order.phone}`} className="underline">+91 {order.phone}</a></>}</p>
            <p className="mt-1 text-xs text-ink-soft">{order.user ? "Registered customer" : "Guest checkout"}</p>
            <h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-soft">Ship to</h3>
            <address className="mt-1 text-sm not-italic leading-relaxed">
              <strong>{a.fullName}</strong><br />{a.line1}<br />{a.line2 && <>{a.line2}<br /></>}{a.landmark && <>Near {a.landmark}<br /></>}{a.city}, {a.state} {a.pincode}<br />{a.phone}
            </address>
            {order.customerNote && <p className="mt-3 rounded-lg bg-turmeric/15 p-3 text-sm"><strong>Note:</strong> {order.customerNote}</p>}
          </Card>
          {order.shipments.length > 0 && (
            <Card title="Shipments">
              <ul className="space-y-2 text-sm">
                {order.shipments.map((s) => (
                  <li key={s.id}>{s.carrier ?? "Courier"} {s.trackingNumber && <>· <strong>{s.trackingNumber}</strong></>} — {s.status.toLowerCase().replace(/_/g, " ")}{s.shippedAt && <span className="block text-xs text-ink-soft">Shipped {dt(s.shippedAt)}</span>}</li>
                ))}
              </ul>
            </Card>
          )}
          <Card title="History">
            <ol className="space-y-3 text-sm">
              {order.events.map((e) => (
                <li key={e.id} className="border-l-2 border-turmeric pl-3">
                  <p>{e.message}</p>
                  <p className="text-xs text-ink-soft">{dt(e.createdAt)}</p>
                </li>
              ))}
            </ol>
            {canWrite && <NoteForm orderId={order.id} />}
          </Card>
          <Link href={`/order/${order.trackingToken}`} target="_blank" className="block text-center text-sm font-bold text-forest underline">View customer&apos;s order page</Link>
        </div>
      </div>
    </>
  );
}
