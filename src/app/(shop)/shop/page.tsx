import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getProducts, isSortKey } from "@/lib/catalog/repo";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { Container, PageTitle } from "@/components/shop/ui";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shop all", description: "Masala, milk, oils, jewels and silks from Bay's." };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = one(sp.q)?.trim().slice(0, 80) || undefined;
  const category = one(sp.category) || undefined;
  const sortRaw = one(sp.sort);
  const sort = isSortKey(sortRaw) ? sortRaw : "featured";
  const [categories, products] = await Promise.all([getCategories(), getProducts({ q, category, sort })]);

  const chip = "whitespace-nowrap rounded-full border-2 px-4 py-2 text-sm font-bold transition";
  const href = (c?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (c) p.set("category", c);
    if (sort !== "featured") p.set("sort", sort);
    const s = p.toString();
    return s ? `/shop?${s}` : "/shop";
  };

  return (
    <Container>
      <PageTitle
        eyebrow="Shop"
        title={q ? `Results for “${q}”` : "Shop all"}
        intro={q ? undefined : "Everyday essentials and heritage craft, all in one place."}
      />
      <nav aria-label="Filter by category" className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4">
        <Link href={href()} aria-current={!category ? "page" : undefined} className={cn(chip, !category ? "border-forest bg-forest text-cream" : "border-forest/20 text-forest hover:border-forest")}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={href(c.slug)}
            aria-current={category === c.slug ? "page" : undefined}
            className={cn(chip, category === c.slug ? "border-forest bg-forest text-cream" : "border-forest/20 text-forest hover:border-forest")}
          >
            {c.name}
          </Link>
        ))}
      </nav>
      <ProductGrid
        products={products}
        sort={sort}
        action="/shop"
        hidden={{ q, category }}
        emptyText={q ? `Nothing found for “${q}”.` : "No products here yet."}
      />
    </Container>
  );
}
