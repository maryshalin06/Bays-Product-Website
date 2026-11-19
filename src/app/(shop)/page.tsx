import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Droplets, HeartHandshake, Home as HomeIcon, Leaf, Sparkles } from "lucide-react";
import { getCategories, getCollections, getProducts } from "@/lib/catalog/repo";
import { categoryThemes } from "@/lib/catalog/themes";
import { CategoryIcon } from "@/components/brand/CategoryIcon";
import { ShapeCluster } from "@/components/brand/Shapes";
import { Tagline } from "@/components/brand/Logo";
import { ProductCard } from "@/components/shop/ProductCard";
import { ButtonLink, Container, Eyebrow } from "@/components/shop/ui";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const values = [
  { icon: Sparkles, title: "Quality ingredients", text: "Everyday staples chosen with care." },
  { icon: HomeIcon, title: "For every home", text: "From the kitchen shelf to celebrations." },
  { icon: HeartHandshake, title: "Trusted across generations", text: "Familiar flavours, modern convenience." },
  { icon: Leaf, title: "A brighter tomorrow", text: "Refill, reuse and reduce with our oil stations." },
];

export default async function HomePage() {
  const [categories, featured, collections] = await Promise.all([
    getCategories(),
    getProducts({ sort: "featured" }),
    getCollections({ homeOnly: true }),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-forest text-cream">
        <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="rise-in relative z-10">
            <Tagline tone="light" className="mb-5 text-turmeric" />
            <h1 className="font-display text-5xl font-black leading-[0.95] sm:text-6xl lg:text-7xl">
              Goodness for <span className="text-turmeric">everyday</span> life.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-cream/85">
              Masala, milk, oils, jewels and silks — everyday essentials and heritage craft from one Indian brand you
              can trust.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/shop" variant="accent" className="px-8 py-4 text-base">
                Shop all <ArrowRight aria-hidden className="h-5 w-5" />
              </ButtonLink>
              <ButtonLink href="/refill" variant="light" className="px-8 py-4 text-base">
                <Droplets aria-hidden className="h-5 w-5" /> Oil refill stations
              </ButtonLink>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <ShapeCluster className="absolute -right-10 -top-10 w-56 opacity-90 sm:w-72" />
            <div className="relative grid grid-cols-2 gap-4">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-lift)]">
                <Image src="/brand/reference/board-masala.png" alt="Bay's turmeric powder pouch" fill priority sizes="(min-width: 1024px) 22vw, 45vw" className="object-cover" />
              </div>
              <div className="relative mt-10 aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-lift)]">
                <Image src="/brand/reference/board-oils.png" alt="Bay's cold pressed groundnut oil bottle" fill priority sizes="(min-width: 1024px) 22vw, 45vw" className="object-cover" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Categories */}
      <Container className="py-16 sm:py-20">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <Eyebrow>Shop by category</Eyebrow>
            <h2 className="mt-2 font-display text-3xl font-black text-forest sm:text-4xl">Five worlds, one brand</h2>
          </div>
          <Link href="/shop" className="hidden font-bold text-forest underline-offset-4 hover:underline sm:block">
            View all products
          </Link>
        </div>
        <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
          {categories.map((c) => {
            const theme = categoryThemes[c.themeKey] ?? categoryThemes.default;
            return (
              <li key={c.slug} className="w-56 shrink-0 snap-start sm:w-auto">
                <Link
                  href={`/category/${c.slug}`}
                  className={cn(
                    "group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-lift)]",
                    theme.surface,
                    theme.text,
                  )}
                >
                  {c.imageUrl && (
                    <Image
                      src={c.imageUrl}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 60vw"
                      className="object-cover opacity-90 transition duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="relative">
                    <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-cream">
                      <CategoryIcon slug={c.slug} className="h-7 w-7" />
                    </span>
                    <p className="font-display text-2xl font-black text-white">{c.name}</p>
                    <p className="text-sm font-semibold text-white/85">{c.tagline}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="bg-cream-200/60 py-16 sm:py-20">
          <Container>
            <div className="mb-8">
              <Eyebrow>Featured</Eyebrow>
              <h2 className="mt-2 font-display text-3xl font-black text-forest sm:text-4xl">Everyday favourites</h2>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {featured.slice(0, 8).map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 2} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Collections */}
      {collections.length > 0 && (
        <Container className="py-16 sm:py-20">
          <div className="mb-8">
            <Eyebrow>Collections</Eyebrow>
            <h2 className="mt-2 font-display text-3xl font-black text-forest sm:text-4xl">Curated for you</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collections.slice(0, 6).map((c, i) => (
              <Link
                key={c.slug}
                href={c.href}
                className={cn(
                  "group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-[var(--radius-card)] bg-forest p-6 text-cream shadow-[var(--shadow-soft)]",
                  i === 0 && "lg:row-span-2 lg:min-h-full",
                )}
              >
                {c.imageUrl && (
                  <Image src={c.imageUrl} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover opacity-80 transition duration-500 group-hover:scale-105" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/90 via-forest-900/30 to-transparent" />
                <div className="relative">
                  <h3 className="font-display text-2xl font-black">{c.title}</h3>
                  <p className="mt-1 text-cream/85">{c.blurb}</p>
                  <span className="mt-3 inline-flex items-center gap-1 font-bold text-turmeric">
                    Explore <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      )}

      {/* Refill */}
      <section className="bg-turmeric">
        <Container className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-lift)]">
            <Image src="/brand/reference/board-kiosk.png" alt="Bay's oil refill station concept" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="text-forest">
            <Eyebrow className="text-forest/70">Refill · Reuse · Reduce</Eyebrow>
            <h2 className="mt-2 font-display text-4xl font-black sm:text-5xl">Bring your bottle. Fill it fresh.</h2>
            <p className="mt-4 max-w-lg text-lg text-forest/80">
              Bay&apos;s oil refill stations let you buy exactly the cooking oil you need, in your own container — less
              plastic, less waste.
            </p>
            <ButtonLink href="/refill" className="mt-8 px-8 py-4">
              Find a refill station <ArrowRight aria-hidden className="h-5 w-5" />
            </ButtonLink>
          </div>
        </Container>
      </section>

      {/* Values */}
      <Container className="py-16 sm:py-20">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-[var(--radius-card)] border border-forest/10 bg-white/60 p-6">
              <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-forest text-forest">
                <Icon aria-hidden className="h-6 w-6" />
              </span>
              <h3 className="font-display text-xl font-extrabold text-forest">{title}</h3>
              <p className="mt-1 text-ink-soft">{text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
