import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCategory, getProducts, isSortKey } from "@/lib/catalog/repo";
import { categoryThemes } from "@/lib/catalog/themes";
import { CategoryIcon } from "@/components/brand/CategoryIcon";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { Container } from "@/components/shop/ui";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCategory((await params).slug);
  return c ? { title: c.name, description: c.description || c.tagline } : { title: "Not found" };
}

const DELIVERY_NOTE: Record<string, string> = {
  COLD_CHAIN: "Delivered cold, only to PIN codes with cold-chain coverage.",
  INSURED: "Insured delivery with signature on receipt.",
  IN_STORE_ONLY: "Available in store only.",
};

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await getCategory(slug);
  if (!category) notFound();
  const sortRaw = Array.isArray(sp.sort) ? sp.sort[0] : sp.sort;
  const sort = isSortKey(sortRaw) ? sortRaw : "featured";
  const products = await getProducts({ category: slug, sort });
  const theme = categoryThemes[category.themeKey] ?? categoryThemes.default;

  return (
    <>
      <section className={cn(theme.surface, theme.text)}>
        <Container className="grid items-center gap-8 py-12 sm:py-16 md:grid-cols-[1.3fr_1fr]">
          <div>
            <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-cream">
              <CategoryIcon slug={category.slug} className="h-8 w-8" />
            </span>
            <p className="text-xs font-bold uppercase tracking-[0.22em] opacity-80">{category.tagline}</p>
            <h1 className="mt-2 font-display text-5xl font-black sm:text-6xl">{category.name}</h1>
            {category.description && <p className="mt-4 max-w-xl text-lg opacity-90">{category.description}</p>}
            {DELIVERY_NOTE[category.deliveryMode] && (
              <p className="mt-4 inline-block rounded-full bg-black/15 px-4 py-2 text-sm font-semibold">
                {DELIVERY_NOTE[category.deliveryMode]}
              </p>
            )}
          </div>
          {category.imageUrl && (
            <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-lift)]">
              <Image src={category.imageUrl} alt={category.imageAlt} fill priority sizes="(min-width: 768px) 30vw, 90vw" className="object-cover" />
            </div>
          )}
        </Container>
      </section>
      <Container className="pt-10">
        <ProductGrid products={products} sort={sort} action={`/category/${slug}`} emptyText={`No ${category.name.toLowerCase()} products yet.`} />
      </Container>
    </>
  );
}
