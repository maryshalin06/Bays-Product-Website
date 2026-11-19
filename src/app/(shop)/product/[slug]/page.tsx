import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategory, getProduct, getRelatedProducts, lowestPrice } from "@/lib/catalog/repo";
import { categoryThemes } from "@/lib/catalog/themes";
import { ProductPurchase } from "@/components/shop/ProductPurchase";
import { ProductCard } from "@/components/shop/ProductCard";
import { PincodeCheck } from "@/components/shop/PincodeCheck";
import { Container, Eyebrow, Notice } from "@/components/shop/ui";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Not found" };
  return {
    title: p.seoTitle ?? p.name,
    description: p.seoDescription ?? p.shortDescription,
    openGraph: { images: p.images[0] ? [{ url: p.images[0].url, alt: p.images[0].alt }] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [category, related] = await Promise.all([getCategory(product.categorySlug), getRelatedProducts(product)]);
  const theme = categoryThemes[product.categorySlug] ?? categoryThemes.default;
  const [main, ...rest] = product.images;

  // Attribute rows in the order the category defines, then any extras.
  const schema = category?.attributeSchema ?? [];
  const known = new Set(schema.map((f) => f.key));
  const rows = [
    ...schema.filter((f) => product.attributes[f.key]).map((f) => ({ label: f.label, value: product.attributes[f.key] })),
    ...Object.entries(product.attributes)
      .filter(([k, v]) => !known.has(k) && v)
      .map(([k, v]) => ({ label: k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()), value: v })),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    image: product.images.map((i) => new URL(i.url, siteConfig.url).toString()),
    sku: product.variants[0]?.sku,
    brand: { "@type": "Brand", name: "Bay's" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: (lowestPrice(product) / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: product.variants.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <Container className="pb-24 pt-6 lg:pb-0">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-soft">
        <ol className="flex flex-wrap gap-1.5">
          <li><Link href="/" className="hover:underline">Home</Link> /</li>
          {category && (
            <li><Link href={`/category/${category.slug}`} className="hover:underline">{category.name}</Link> /</li>
          )}
          <li aria-current="page" className="font-semibold text-forest">{product.name}</li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="space-y-4">
          {main && (
            <div className={`relative aspect-square overflow-hidden rounded-[var(--radius-card)] ${theme.surface}`}>
              <Image src={main.url} alt={main.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              {product.isDemo && (
                <span className="absolute left-4 top-4 rounded-full bg-forest/85 px-3 py-1 text-xs font-bold uppercase tracking-widest text-cream">Demo listing</span>
              )}
            </div>
          )}
          {rest.length > 0 && (
            <div className="grid grid-cols-3 gap-4">
              {rest.map((img) => (
                <div key={img.url} className="relative aspect-square overflow-hidden rounded-2xl bg-cream-200">
                  <Image src={img.url} alt={img.alt} fill sizes="(min-width: 1024px) 16vw, 33vw" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>{product.subcategory ?? theme.label}</Eyebrow>
          <h1 className="mt-2 font-display text-4xl font-black leading-tight text-forest sm:text-5xl">{product.name}</h1>
          <p className="mt-3 text-lg text-ink-soft">{product.shortDescription}</p>

          <div className="mt-6">
            <ProductPurchase product={product} />
          </div>

          <div className="mt-6 space-y-3">
            {product.deliveryNote && <Notice>{product.deliveryNote}</Notice>}
            {product.refillEligible && (
              <Notice tone="warn">
                Refill eligible — top up at a <Link href="/refill" className="font-bold underline">Bay&apos;s oil refill station</Link>.
              </Notice>
            )}
            <PincodeCheck needsColdChain={!!product.requiresColdChain || category?.deliveryMode === "COLD_CHAIN"} />
          </div>

          <section className="mt-8 border-t border-forest/10 pt-6">
            <h2 className="font-display text-xl font-extrabold text-forest">About this product</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-ink">{product.description}</p>
          </section>

          {rows.length > 0 && (
            <section className="mt-6">
              <h2 className="sr-only">Details</h2>
              <dl className="divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white/60">
                {rows.map((r) => (
                  <div key={r.label} className="grid grid-cols-[10rem_1fr] gap-4 px-4 py-3 text-sm">
                    <dt className="font-bold text-forest">{r.label}</dt>
                    <dd className="text-ink">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-3xl font-black text-forest">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </Container>
  );
}
