import Link from "next/link";
import { SORT_OPTIONS } from "@/lib/catalog/helpers";
import type { Product, SortKey } from "@/lib/catalog/types";
import { ProductCard } from "./ProductCard";
import { buttonStyles } from "./ui";

/** Product listing with a no-JS sort form (GET), used by /shop and /category/[slug]. */
export function ProductGrid({
  products,
  sort,
  action,
  hidden = {},
  emptyText = "No products match yet.",
}: {
  products: Product[];
  sort: SortKey;
  action: string;
  hidden?: Record<string, string | undefined>;
  emptyText?: string;
}) {
  return (
    <div>
      <form action={action} method="get" className="mb-6 flex flex-wrap items-center justify-between gap-3">
        {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
        <p className="text-sm font-semibold text-ink-soft" aria-live="polite">
          {products.length} {products.length === 1 ? "product" : "products"}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-sm font-bold text-forest">
            Sort by
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="h-11 rounded-full border border-forest/25 bg-white px-4 text-sm font-semibold"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button type="submit" className={`${buttonStyles.outline} h-11 px-4 py-0 text-sm`}>
            Apply
          </button>
        </div>
      </form>

      {products.length ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-dashed border-forest/25 bg-white/60 p-12 text-center">
          <p className="font-display text-xl font-extrabold text-forest">{emptyText}</p>
          <Link href="/shop" className="mt-4 inline-block font-bold text-forest underline underline-offset-4">
            Browse everything
          </Link>
        </div>
      )}
    </div>
  );
}
