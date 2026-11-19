import Image from "next/image";
import Link from "next/link";
import { formatPaise, percentOff } from "@/lib/format";
import { lowestPrice } from "@/lib/catalog/repo";
import { categoryThemes } from "@/lib/catalog/themes";
import type { Product } from "@/lib/catalog/types";
import { QuickAdd } from "./QuickAdd";
import { WishlistButton } from "./WishlistButton";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const theme = categoryThemes[product.categorySlug] ?? categoryThemes.default;
  const image = product.images[0];
  const from = lowestPrice(product);
  const first = product.variants[0];
  const pct = first ? percentOff(first.priceInPaise, first.compareAtInPaise) : null;
  const multi = product.variants.length > 1;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-lift)]">
      <div className={`relative aspect-[4/5] overflow-hidden ${theme.surface}`}>
        <Link href={`/product/${product.slug}`} className="absolute inset-0" aria-label={product.name}>
          {image && (
            <Image
              src={image.url}
              alt={image.alt}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          )}
        </Link>
        <WishlistButton slug={product.slug} name={product.name} className="absolute right-3 top-3" />
        {pct && (
          <span className="absolute left-3 top-3 rounded-full bg-chilli px-3 py-1 text-xs font-black text-white">
            {pct}% off
          </span>
        )}
        {product.isDemo && (
          <span className="absolute bottom-3 left-3 rounded-full bg-forest/85 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-widest text-cream">
            Demo
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink-soft">{theme.label}</p>
        <h3 className="font-display text-lg font-extrabold leading-snug text-forest sm:text-xl">
          <Link href={`/product/${product.slug}`} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-ink-soft">{product.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className="font-display text-xl font-extrabold text-forest">
            {multi && <span className="mr-1 text-xs font-bold text-ink-soft">From</span>}
            {formatPaise(from)}
          </p>
          <QuickAdd product={product} />
        </div>
      </div>
    </article>
  );
}
