import type { Metadata } from "next";
import { getProducts } from "@/lib/catalog/repo";
import { ProductCard } from "@/components/shop/ProductCard";
import { Container, PageTitle } from "@/components/shop/ui";
import { WishlistGrid } from "./WishlistGrid";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const products = await getProducts();
  return (
    <Container>
      <PageTitle eyebrow="Saved" title="Your wishlist" />
      <WishlistGrid cards={products.map((p) => ({ slug: p.slug, node: <ProductCard product={p} /> }))} />
    </Container>
  );
}
