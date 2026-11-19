"use client";

import { useId, useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { formatPaise, percentOff } from "@/lib/format";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { MAX_PER_LINE, useShop } from "./CartProvider";
import { WishlistButton } from "./WishlistButton";

export function ProductPurchase({ product }: { product: Product }) {
  const { addToCart } = useShop();
  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [quantity, setQuantity] = useState(1);
  const groupId = useId();

  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const soldOut = variant.stock <= 0;
  const max = Math.max(1, Math.min(variant.stock, MAX_PER_LINE));
  const pct = percentOff(variant.priceInPaise, variant.compareAtInPaise);

  function add() {
    if (!soldOut) addToCart(product, variant, quantity);
  }

  return (
    <div>
      <div className="flex items-end gap-3">
        <p className="font-display text-4xl font-extrabold text-forest">{formatPaise(variant.priceInPaise)}</p>
        {variant.compareAtInPaise && variant.compareAtInPaise > variant.priceInPaise && (
          <>
            <p className="pb-1 text-lg text-ink-soft line-through">
              <span className="sr-only">Compare-at price </span>
              {formatPaise(variant.compareAtInPaise)}
            </p>
            {pct && <span className="mb-1.5 rounded-full bg-chilli px-2.5 py-0.5 text-xs font-black text-white">{pct}% off</span>}
          </>
        )}
      </div>
      <p className="mt-1 text-xs text-ink-soft">Inclusive of applicable taxes where indicated at checkout.</p>

      {product.variants.length > 1 && (
        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-ink-soft">Size</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => {
              const selected = v.id === variantId;
              const out = v.stock <= 0;
              return (
                <label
                  key={v.id}
                  className={cn(
                    "relative cursor-pointer rounded-full border-2 px-5 py-2.5 text-sm font-bold transition has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cobalt",
                    selected ? "border-forest bg-forest text-cream" : "border-forest/25 text-forest hover:border-forest",
                    out && "cursor-not-allowed opacity-45",
                  )}
                >
                  <input
                    type="radio"
                    name={`variant-${groupId}`}
                    value={v.id}
                    checked={selected}
                    disabled={out}
                    onChange={() => {
                      setVariantId(v.id);
                      setQuantity(1);
                    }}
                    className="sr-only"
                  />
                  {v.name}
                  {out && <span className="sr-only"> (sold out)</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-full border-2 border-forest/25">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity <= 1 || soldOut}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full hover:bg-forest/10 disabled:opacity-35"
          >
            <Minus aria-hidden className="h-4 w-4" />
          </button>
          <output aria-label="Quantity" className="w-8 text-center font-bold">
            {quantity}
          </output>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={quantity >= max || soldOut}
            onClick={() => setQuantity((q) => Math.min(max, q + 1))}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full hover:bg-forest/10 disabled:opacity-35"
          >
            <Plus aria-hidden className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={add}
          disabled={soldOut}
          className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-forest px-8 text-base font-bold text-cream transition hover:bg-forest-700 disabled:cursor-not-allowed disabled:bg-forest/30 sm:flex-none sm:min-w-56"
        >
          <ShoppingBag aria-hidden className="h-5 w-5" />
          {soldOut ? "Sold out" : "Add to cart"}
        </button>

        <WishlistButton slug={product.slug} name={product.name} withLabel className="h-14 border-2 border-forest/25 bg-transparent" />
      </div>

      <p className="mt-3 text-xs text-ink-soft">SKU {variant.sku}</p>

      {/* Sticky add-to-cart bar for small screens */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-forest/10 bg-cream/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-forest">{product.name}</p>
            <p className="text-sm text-ink-soft">
              {variant.name} · {formatPaise(variant.priceInPaise)}
            </p>
          </div>
          <button
            type="button"
            onClick={add}
            disabled={soldOut}
            className="h-12 rounded-full bg-forest px-6 font-bold text-cream disabled:bg-forest/30"
          >
            {soldOut ? "Sold out" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
