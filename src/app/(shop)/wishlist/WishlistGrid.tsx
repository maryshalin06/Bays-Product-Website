"use client";

import Link from "next/link";
import { useShop } from "@/components/shop/CartProvider";
import { buttonStyles } from "@/components/shop/ui";

/** Server renders every published product card; the client shows only saved ones (wishlist lives in the browser). */
export function WishlistGrid({ cards }: { cards: { slug: string; node: React.ReactNode }[] }) {
  const { wishlist, hydrated } = useShop();
  if (!hydrated) return null;
  const saved = cards.filter((c) => wishlist.includes(c.slug));
  if (!saved.length)
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-forest/25 bg-white/60 p-12 text-center">
        <p className="font-display text-xl font-extrabold text-forest">Nothing saved yet</p>
        <p className="mt-1 text-ink-soft">Tap the heart on any product to save it here.</p>
        <Link href="/shop" className={`${buttonStyles.primary} mt-5`}>Browse products</Link>
      </div>
    );
  return <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{saved.map((c) => <div key={c.slug}>{c.node}</div>)}</div>;
}
