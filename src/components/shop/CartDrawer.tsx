"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatPaise } from "@/lib/format";
import { siteConfig } from "@/lib/site-config";
import { useShop } from "./CartProvider";

export function CartDrawer() {
  const { lines, subtotalInPaise, cartOpen, closeCart, setQuantity, removeLine, hydrated } = useShop();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (cartOpen && !dialog.open) dialog.showModal();
    if (!cartOpen && dialog.open) dialog.close();
  }, [cartOpen]);

  const threshold = siteConfig.freeShippingThresholdInPaise;
  const remaining = Math.max(0, threshold - subtotalInPaise);
  const progress = Math.min(100, Math.round((subtotalInPaise / threshold) * 100));

  return (
    <dialog
      ref={ref}
      aria-labelledby="cart-title"
      onClose={closeCart}
      onClick={(e) => {
        if (e.target === ref.current) closeCart();
      }}
      className="m-0 ml-auto h-dvh max-h-none w-[min(26rem,100vw)] bg-cream p-0 text-ink backdrop:bg-forest-900/50"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-forest/10 px-5 py-4">
          <h2 id="cart-title" className="font-display text-2xl font-extrabold text-forest">
            Your cart
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-forest hover:bg-forest/10"
          >
            <X aria-hidden className="h-6 w-6" />
          </button>
        </div>

        {hydrated && lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-turmeric/30 text-forest">
              <ShoppingBag aria-hidden className="h-7 w-7" />
            </span>
            <p className="font-display text-xl font-extrabold text-forest">Your cart is empty</p>
            <p className="text-sm text-ink-soft">Add a few everyday essentials to get started.</p>
            <Link
              href="/shop"
              onClick={closeCart}
              className="rounded-full bg-forest px-6 py-3 font-bold text-cream hover:bg-forest-700"
            >
              Shop all products
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-forest/10 px-5 py-3 text-sm">
              {remaining > 0 ? (
                <p>
                  Add <strong>{formatPaise(remaining)}</strong> more for free delivery.
                </p>
              ) : (
                <p className="font-semibold text-forest">You have unlocked free delivery.</p>
              )}
              <div
                role="progressbar"
                aria-label="Progress to free delivery"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="mt-2 h-2 overflow-hidden rounded-full bg-forest/10"
              >
                <div className="h-full rounded-full bg-turmeric transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <ul className="flex-1 divide-y divide-forest/10 overflow-y-auto px-5">
              {lines.map((line) => (
                <li key={line.variantId} className="flex gap-4 py-4">
                  <Link
                    href={`/product/${line.productSlug}`}
                    onClick={closeCart}
                    className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-cream-200"
                  >
                    {line.imageUrl && (
                      <Image src={line.imageUrl} alt={line.imageAlt} fill sizes="80px" className="object-cover" />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/product/${line.productSlug}`}
                      onClick={closeCart}
                      className="font-bold leading-snug text-forest hover:underline"
                    >
                      {line.productName}
                    </Link>
                    <p className="text-sm text-ink-soft">{line.variantName}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-full border border-forest/25">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${line.productName} ${line.variantName}`}
                          onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-forest/10"
                        >
                          <Minus aria-hidden className="h-4 w-4" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold" aria-live="polite">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${line.productName} ${line.variantName}`}
                          disabled={line.quantity >= line.maxQuantity}
                          onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-forest/10 disabled:opacity-35"
                        >
                          <Plus aria-hidden className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="font-bold text-forest">{formatPaise(line.unitPriceInPaise * line.quantity)}</p>
                    </div>
                    {line.quantity >= line.maxQuantity && (
                      <p className="mt-1 text-xs text-chilli">Maximum quantity for this item.</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${line.productName} ${line.variantName} from cart`}
                    onClick={() => removeLine(line.variantId)}
                    className="-mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-chilli/10 hover:text-chilli"
                  >
                    <Trash2 aria-hidden className="h-4.5 w-4.5" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="space-y-3 border-t border-forest/10 bg-white/50 px-5 py-4">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">Subtotal</span>
                <span className="font-display text-2xl font-extrabold text-forest">
                  {formatPaise(subtotalInPaise)}
                </span>
              </div>
              <p className="text-xs text-ink-soft">Taxes and shipping are calculated at checkout.</p>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="block rounded-full bg-forest px-6 py-3.5 text-center font-bold text-cream transition hover:bg-forest-700"
              >
                Continue to checkout
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
