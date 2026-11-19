import type { Metadata } from "next";
import Image from "next/image";
import { LeafBlock } from "@/components/brand/Shapes";
import { ButtonLink, Container, Eyebrow } from "@/components/shop/ui";

export const metadata: Metadata = { title: "Our story", description: "Bay's: goodness for everyday life." };

export default function OurStoryPage() {
  return (
    <>
      <section className="bg-forest text-cream">
        <Container className="grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <Eyebrow className="text-turmeric">Our story</Eyebrow>
            <h1 className="mt-3 font-display text-5xl font-black leading-tight sm:text-6xl">Simple. Bold. Indian. Modern.</h1>
            <p className="mt-6 max-w-xl text-lg text-cream/85">
              Bay&apos;s brings together the things an Indian home reaches for every day — masala, milk and oil — and the
              things it treasures for celebrations — jewels and silks. One brand, built on trust, warmth and quality.
            </p>
          </div>
          <LeafBlock className="mx-auto max-w-xs rounded-[var(--radius-card)]" />
        </Container>
      </section>
      <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-2">
        <div className="relative aspect-[3/2] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-soft)]">
          <Image src="/brand/reference/board-signage.png" alt="Bay's store signage" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="space-y-5 text-lg leading-relaxed text-ink">
          <h2 className="font-display text-3xl font-black text-forest">What we stand for</h2>
          <p><strong className="text-forest">Quality first.</strong> Everyday staples should be dependable. We choose what goes on our shelves with care.</p>
          <p><strong className="text-forest">Rooted in tradition.</strong> Flavours, weaves and craft that families have trusted for generations.</p>
          <p><strong className="text-forest">A brighter tomorrow.</strong> Our oil refill stations help cut single-use plastic — bring your bottle, fill it fresh.</p>
          <ButtonLink href="/shop" className="mt-2">Shop Bay&apos;s</ButtonLink>
        </div>
      </Container>
    </>
  );
}
