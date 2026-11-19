import { ButtonLink, Container } from "@/components/shop/ui";

export default function NotFound() {
  return (
    <Container className="max-w-xl py-24 text-center">
      <p className="font-display text-8xl font-black text-turmeric">404</p>
      <h1 className="mt-4 font-display text-4xl font-black text-forest">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-ink-soft">It may have moved, or the product may no longer be available.</p>
      <div className="mt-8 flex justify-center gap-3">
        <ButtonLink href="/">Go home</ButtonLink>
        <ButtonLink href="/shop" variant="outline">Shop all</ButtonLink>
      </div>
    </Container>
  );
}
