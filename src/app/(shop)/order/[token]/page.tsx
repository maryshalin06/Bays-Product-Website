import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Package, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { formatPaise } from "@/lib/format";
import { ORDER_STATUS_LABEL, ORDER_STEPS, STATUS_TONE, type ShippingAddress } from "@/lib/orders";
import { Container, Notice, buttonStyles } from "@/components/shop/ui";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { token } = await params;
  const { new: isNew } = await searchParams;
  if (!/^[a-z0-9]{20,40}$/i.test(token)) notFound();
  const order = await db.order.findUnique({
    where: { trackingToken: token },
    include: { items: true, shipments: { orderBy: { createdAt: "desc" } }, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!order) notFound();

  const addr = order.shippingAddress as unknown as ShippingAddress;
  const stepIndex = ORDER_STEPS.indexOf(order.status);
  const shipment = order.shipments[0];

  return (
    <Container className="max-w-4xl py-10">
      {isNew && order.status !== "PENDING_PAYMENT" && (
        <div className="mb-8 rounded-[var(--radius-card)] bg-forest p-8 text-center text-cream">
          <CheckCircle2 aria-hidden className="mx-auto h-12 w-12 text-turmeric" />
          <h1 className="mt-3 font-display text-4xl font-black">Thank you!</h1>
          <p className="mt-2 text-cream/85">Your order is placed. A confirmation has been sent to {order.email}.</p>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">Order</p>
          <h2 className="font-display text-3xl font-black text-forest">{order.number}</h2>
          <p className="text-sm text-ink-soft">
            {(order.placedAt ?? order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}
          </p>
        </div>
        <span className={cn("rounded-full px-4 py-2 text-sm font-bold", STATUS_TONE[order.status])}>{ORDER_STATUS_LABEL[order.status]}</span>
      </div>

      {order.status === "PENDING_PAYMENT" && (
        <div className="mt-6"><Notice tone="warn">We haven&apos;t received payment for this order yet. If you were charged, it will update within a few minutes.</Notice></div>
      )}
      {order.status === "CANCELLED" && order.cancelReason && (
        <div className="mt-6"><Notice tone="error">Cancelled: {order.cancelReason}</Notice></div>
      )}

      {stepIndex >= 0 && (
        <ol className="mt-8 grid grid-cols-5 gap-2" aria-label="Order progress">
          {ORDER_STEPS.map((s, i) => {
            const done = i <= stepIndex;
            const Icon = [Clock, CheckCircle2, Package, Truck, CheckCircle2][i];
            return (
              <li key={s} className="text-center" aria-current={i === stepIndex ? "step" : undefined}>
                <div className={cn("mx-auto flex h-10 w-10 items-center justify-center rounded-full", done ? "bg-forest text-cream" : "bg-forest/10 text-ink-soft")}>
                  <Icon aria-hidden className="h-5 w-5" />
                </div>
                <div className={cn("mt-2 h-1 rounded-full", done ? "bg-turmeric" : "bg-forest/10")} />
                <p className={cn("mt-2 text-xs font-bold", done ? "text-forest" : "text-ink-soft")}>{ORDER_STATUS_LABEL[s]}</p>
              </li>
            );
          })}
        </ol>
      )}

      {shipment && (shipment.trackingNumber || shipment.carrier) && (
        <div className="mt-8 rounded-2xl border border-forest/15 bg-white/70 p-4 text-sm">
          <p className="font-bold text-forest">Shipment</p>
          <p>
            {shipment.carrier} {shipment.trackingNumber && <>· Tracking no. <strong>{shipment.trackingNumber}</strong></>}
          </p>
          {shipment.trackingUrl && /^https:\/\//.test(shipment.trackingUrl) && (
            <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-cobalt underline">Track with carrier</a>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-soft)]">
          <h3 className="font-display text-xl font-extrabold text-forest">Items</h3>
          <ul className="mt-3 divide-y divide-forest/10">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                <span>
                  <span className="font-bold text-forest">{i.productName}</span> · {i.variantName} × {i.quantity}
                </span>
                <span className="font-semibold">{formatPaise(i.lineTotalMinor)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-forest/10 pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(order.subtotalMinor)}</dd></div>
            {order.discountMinor > 0 && <div className="flex justify-between"><dt>Discount {order.discountCode && `(${order.discountCode})`}</dt><dd>−{formatPaise(order.discountMinor)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{order.shippingMinor ? formatPaise(order.shippingMinor) : "Free"}</dd></div>
            <div className="flex justify-between pt-2 text-base font-bold text-forest"><dt>Total</dt><dd>{formatPaise(order.totalMinor)}</dd></div>
            <p className="text-xs text-ink-soft">Includes {formatPaise(order.taxIncludedMinor)} GST.</p>
          </dl>
        </section>
        <section className="rounded-[var(--radius-card)] bg-white p-6 text-sm shadow-[var(--shadow-soft)]">
          <h3 className="font-display text-xl font-extrabold text-forest">Delivering to</h3>
          <address className="mt-3 not-italic leading-relaxed">
            <strong>{addr.fullName}</strong><br />
            {addr.line1}<br />
            {addr.line2 && <>{addr.line2}<br /></>}
            {addr.landmark && <>Near {addr.landmark}<br /></>}
            {addr.city}, {addr.state} {addr.pincode}<br />
            {addr.phone}
          </address>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/shop" className={buttonStyles.primary}>Continue shopping</Link>
        <Link href="/contact" className={buttonStyles.outline}>Need help?</Link>
      </div>
    </Container>
  );
}
