"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import type { Product } from "@/lib/catalog/types";
import { useShop } from "./CartProvider";

export function QuickAdd({ product }: { product: Product }) {
  const { addToCart } = useShop();
  const available = product.variants.filter((v) => v.stock > 0);

  if (available.length === 0) {
    return (
      <span className="rounded-full bg-forest/10 px-4 py-2.5 text-sm font-bold text-ink-soft">Sold out</span>
    );
  }

  if (product.variants.length > 1) {
    return (
      <Link
        href={`/product/${product.slug}`}
        className="rounded-full border-2 border-forest px-4 py-2 text-sm font-bold text-forest transition hover:bg-forest hover:text-cream"
      >
        Choose size
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => addToCart(product, available[0])}
      aria-label={`Add ${product.name} to cart`}
      className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-sm font-bold text-cream transition hover:bg-forest-700"
    >
      <Plus aria-hidden className="h-4 w-4" />
      Add
    </button>
  );
}
