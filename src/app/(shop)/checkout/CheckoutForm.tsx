"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Lock, ShieldCheck, ShoppingBag } from "lucide-react";
import { useShop } from "@/components/shop/CartProvider";
import { Field, Notice, buttonStyles, inputStyles } from "@/components/shop/ui";
import { formatPaise } from "@/lib/format";
import { INDIAN_STATES } from "@/lib/validators";
import { cn } from "@/lib/cn";

type Priced = {
  lines: { variantId: string; productName: string; variantName: string; imageUrl: string; imageAlt: string; unitPriceMinor: number; quantity: number; available: number }[];
  issues: { variantId?: string; code: string; message: string; available?: number }[];
  discount: { code: string; applied: boolean; reason?: string; amountMinor: number; freeShipping: boolean } | null;
  totals: { subtotalMinor: number; discountMinor: number; shippingMinor: number; totalMinor: number; taxIncludedMinor: number };
  shipping: { freeThresholdMinor: number };
  pincode?: { serviceable: boolean; city?: string; deliveryDays?: number };
};

type StartResponse = {
  mode: "razorpay" | "simulated";
  orderNumber: string;
  trackingToken: string;
  amountMinor: number;
  providerOrderId: string;
  keyId?: string;
  prefill: { name: string; email: string; contact: string };
};

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: (r: unknown) => void) => void };
  }
}

export function CheckoutForm({ defaults, mode }: { defaults: { email: string; name: string; phone: string }; mode: "razorpay" | "simulated" | "disabled" }) {
  const { lines, hydrated, clearCart, setQuantity, removeLine } = useShop();
  const router = useRouter();
  const [priced, setPriced] = useState<Priced | null>(null);
  const [pincode, setPincode] = useState("");
  const [code, setCode] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sim, setSim] = useState<StartResponse | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const reprice = useCallback(async () => {
    if (!lines.length) return setPriced(null);
    const res = await fetch("/api/cart/price", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        code: appliedCode || undefined,
        pincode: /^[1-9]\d{5}$/.test(pincode) ? pincode : undefined,
      }),
    });
    if (res.ok) setPriced(await res.json());
  }, [lines, appliedCode, pincode]);

  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(reprice, 250);
    return () => clearTimeout(t);
  }, [hydrated, reprice]);

  // Keep the local cart in line with the server: drop unavailable lines and clamp to stock.
  useEffect(() => {
    if (!priced) return;
    for (const issue of priced.issues) {
      if (!issue.variantId) continue;
      if (issue.code === "UNAVAILABLE") removeLine(issue.variantId);
      if (issue.code === "INSUFFICIENT_STOCK" && issue.available !== undefined) setQuantity(issue.variantId, issue.available);
    }
  }, [priced, removeLine, setQuantity]);

  function finish(token: string) {
    clearCart();
    router.push(`/order/${token}?new=1`);
  }

  async function payWithRazorpay(start: StartResponse) {
    if (!window.Razorpay) throw new Error("The payment window couldn't load. Check your connection and try again.");
    await new Promise<void>((resolve) => {
      const rzp = new window.Razorpay!({
        key: start.keyId,
        amount: start.amountMinor,
        currency: "INR",
        name: "Bay's",
        description: `Order ${start.orderNumber}`,
        order_id: start.providerOrderId,
        prefill: start.prefill,
        theme: { color: "#0F3D2E" },
        modal: { ondismiss: () => { setFormError("Payment was cancelled. Your order is saved for 30 minutes — you can try again."); resolve(); } },
        handler: async (resp: Record<string, string>) => {
          const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
          const data = await v.json().catch(() => ({}));
          if (v.ok && data.ok) finish(data.trackingToken);
          else setFormError(data.error ?? "We couldn't confirm your payment. If money was deducted, it will be refunded automatically.");
          resolve();
        },
      });
      rzp.on("payment.failed", () => setFormError("The payment failed. You can try again with another method."));
      rzp.open();
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setErrors({});
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      email: s("email"),
      address: {
        fullName: s("fullName"), phone: s("phone"), line1: s("line1"), line2: s("line2"), landmark: s("landmark"),
        city: s("city"), state: s("state"), pincode: s("pincode"),
      },
      lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      discountCode: appliedCode,
      note: s("note"),
      acceptTerms: f.get("acceptTerms") === "on",
    };
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields: Record<string, string> = {};
        for (const [k, v] of Object.entries((data.fields ?? {}) as Record<string, string[]>)) if (v?.[0]) fields[k] = v[0];
        setErrors(fields);
        setFormError(data.error ?? "Something went wrong. Please try again.");
        if (res.status === 409) reprice();
        return;
      }
      const start = data as StartResponse;
      if (start.mode === "simulated") setSim(start);
      else await payWithRazorpay(start);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function simulate(outcome: "success" | "failure") {
    if (!sim) return;
    setBusy(true);
    const res = await fetch("/api/checkout/simulate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ providerOrderId: sim.providerOrderId, outcome }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (outcome === "success" && data.ok) finish(data.trackingToken);
    else {
      setSim(null);
      setFormError("Payment failed (simulated). You can try again.");
    }
  }

  if (!hydrated) return <p className="py-20 text-center text-ink-soft">Loading your cart…</p>;
  if (!lines.length)
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <ShoppingBag aria-hidden className="mx-auto h-10 w-10 text-forest" />
        <h1 className="mt-4 font-display text-3xl font-black text-forest">Your cart is empty</h1>
        <Link href="/shop" className={cn(buttonStyles.primary, "mt-6")}>Start shopping</Link>
      </div>
    );

  const t = priced?.totals;
  const errProps = (name: string) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${name}-error` : undefined });

  return (
    <>
      {mode === "razorpay" && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />}
      {mode === "disabled" && <div className="mb-6"><Notice tone="warn">Online payments aren&apos;t switched on yet, so orders can&apos;t be placed right now.</Notice></div>}
      <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <h1 className="font-display text-4xl font-black text-forest">Checkout</h1>
          {formError && <Notice tone="error">{formError}</Notice>}

          <fieldset className="space-y-4">
            <legend className="mb-3 font-display text-xl font-extrabold text-forest">Contact</legend>
            <Field label="Email" htmlFor="email" error={errors.email} hint="Order confirmation and updates go here.">
              <input id="email" name="email" type="email" autoComplete="email" required defaultValue={defaults.email} className={inputStyles} {...errProps("email")} />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-xl font-extrabold text-forest">Delivery address</legend>
            <Field label="Full name" htmlFor="fullName" error={errors.fullName} className="sm:col-span-2">
              <input id="fullName" name="fullName" autoComplete="name" required defaultValue={defaults.name} className={inputStyles} {...errProps("fullName")} />
            </Field>
            <Field label="Mobile number" htmlFor="phone" error={errors.phone} hint="10-digit Indian mobile, for delivery updates.">
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required defaultValue={defaults.phone} className={inputStyles} {...errProps("phone")} />
            </Field>
            <Field label="PIN code" htmlFor="pincode" error={errors.pincode}>
              <input id="pincode" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} required value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))} className={inputStyles} {...errProps("pincode")} />
            </Field>
            <Field label="Address line 1" htmlFor="line1" error={errors.line1} className="sm:col-span-2">
              <input id="line1" name="line1" autoComplete="address-line1" placeholder="House / flat no., building, street" required className={inputStyles} {...errProps("line1")} />
            </Field>
            <Field label="Address line 2 (optional)" htmlFor="line2" className="sm:col-span-2">
              <input id="line2" name="line2" autoComplete="address-line2" placeholder="Area, locality" className={inputStyles} />
            </Field>
            <Field label="Landmark (optional)" htmlFor="landmark">
              <input id="landmark" name="landmark" className={inputStyles} />
            </Field>
            <Field label="City" htmlFor="city" error={errors.city}>
              <input id="city" name="city" autoComplete="address-level2" required defaultValue={priced?.pincode?.city ?? ""} key={priced?.pincode?.city ?? "city"} className={inputStyles} {...errProps("city")} />
            </Field>
            <Field label="State" htmlFor="state" error={errors.state} className="sm:col-span-2">
              <select id="state" name="state" autoComplete="address-level1" required defaultValue="" className={inputStyles} {...errProps("state")}>
                <option value="" disabled>Choose a state or union territory</option>
                {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Delivery note (optional)" htmlFor="note" className="sm:col-span-2">
              <textarea id="note" name="note" maxLength={300} rows={2} className={cn(inputStyles, "h-auto py-3")} />
            </Field>
          </fieldset>

          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-5 w-5 accent-forest" />
            <span>
              I agree to the <Link href="/legal/terms" target="_blank" className="font-bold underline">terms</Link>,{" "}
              <Link href="/legal/shipping-returns" target="_blank" className="font-bold underline">shipping &amp; returns</Link> and{" "}
              <Link href="/legal/privacy" target="_blank" className="font-bold underline">privacy policy</Link>.
            </span>
          </label>
          {errors.acceptTerms && <p className="-mt-6 text-sm font-semibold text-chilli">{errors.acceptTerms}</p>}
        </div>

        {/* Summary */}
        <aside aria-label="Order summary" className="h-fit space-y-5 rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-soft)] lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-extrabold text-forest">Order summary</h2>
          <ul className="divide-y divide-forest/10">
            {(priced?.lines ?? []).map((l) => (
              <li key={l.variantId} className="flex gap-3 py-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-cream-200">
                  {l.imageUrl && <Image src={l.imageUrl} alt={l.imageAlt} fill sizes="56px" className="object-cover" />}
                  <span className="absolute -right-0 -top-0 rounded-bl-lg bg-forest px-1.5 text-xs font-bold text-cream">{l.quantity}</span>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-bold text-forest">{l.productName}</p>
                  <p className="text-ink-soft">{l.variantName}</p>
                </div>
                <p className="text-sm font-bold">{formatPaise(l.unitPriceMinor * l.quantity)}</p>
              </li>
            ))}
          </ul>

          {priced?.issues.filter((i) => i.code !== "UNAVAILABLE").map((i, n) => <Notice key={n} tone="warn">{i.message}</Notice>)}

          <div>
            <label htmlFor="code" className="mb-1.5 block text-sm font-bold text-forest">Discount code</label>
            <div className="flex gap-2">
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={cn(inputStyles, "h-11")} />
              <button type="button" onClick={() => setAppliedCode(code.trim())} disabled={!code.trim()} className={cn(buttonStyles.outline, "h-11 py-0")}>Apply</button>
            </div>
            {priced?.discount && (
              <p className={cn("mt-1 text-sm font-semibold", priced.discount.applied ? "text-forest" : "text-chilli")}>
                {priced.discount.applied ? `${priced.discount.code} applied` : priced.discount.reason}
              </p>
            )}
          </div>

          {t ? (
            <dl className="space-y-2 border-t border-forest/10 pt-4 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(t.subtotalMinor)}</dd></div>
              {t.discountMinor > 0 && <div className="flex justify-between text-forest"><dt>Discount</dt><dd>−{formatPaise(t.discountMinor)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{t.shippingMinor ? formatPaise(t.shippingMinor) : "Free"}</dd></div>
              <div className="flex items-baseline justify-between border-t border-forest/10 pt-3">
                <dt className="font-bold">Total</dt>
                <dd className="font-display text-2xl font-extrabold text-forest">{formatPaise(t.totalMinor)}</dd>
              </div>
              <p className="text-xs text-ink-soft">Includes {formatPaise(t.taxIncludedMinor)} GST.</p>
              {priced?.pincode?.serviceable && <p className="text-xs font-semibold text-forest">Estimated delivery: {priced.pincode.deliveryDays} days to {priced.pincode.city}.</p>}
            </dl>
          ) : (
            <p className="text-sm text-ink-soft">Calculating…</p>
          )}

          <button type="submit" disabled={busy || !t} className={cn(buttonStyles.primary, "h-14 w-full text-base")}>
            <Lock aria-hidden className="h-4 w-4" />
            {busy ? "Please wait…" : t ? `Pay ${formatPaise(t.totalMinor)}` : "Pay"}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-ink-soft">
            <ShieldCheck aria-hidden className="h-4 w-4" /> {mode === "simulated" ? "Test mode — payments are simulated." : "Secure payment by Razorpay — UPI, cards, netbanking, wallets."}
          </p>
        </aside>
      </form>

      {sim && (
        <div role="dialog" aria-modal="true" aria-labelledby="sim-title" className="fixed inset-0 z-50 flex items-center justify-center bg-forest-900/60 p-4">
          <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-cream p-6 text-center shadow-[var(--shadow-lift)]">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-chilli">Test mode — no real money</p>
            <h2 id="sim-title" className="mt-2 font-display text-2xl font-black text-forest">Simulated payment</h2>
            <p className="mt-2 text-sm text-ink-soft">Order {sim.orderNumber} · {formatPaise(sim.amountMinor)}</p>
            <div className="mt-6 grid gap-2">
              <button type="button" disabled={busy} onClick={() => simulate("success")} className={buttonStyles.primary}>Pay successfully</button>
              <button type="button" disabled={busy} onClick={() => simulate("failure")} className={buttonStyles.outline}>Fail the payment</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
