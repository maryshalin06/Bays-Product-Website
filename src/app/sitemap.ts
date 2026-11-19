import type { MetadataRoute } from "next";
import { getAllProductSlugs, getCategories } from "@/lib/catalog/repo";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const [slugs, categories] = await Promise.all([getAllProductSlugs(), getCategories()]);
  const pages = ["", "/shop", "/refill", "/our-story", "/contact", "/legal/shipping-returns", "/legal/terms", "/legal/privacy"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}` })),
    ...categories.map((c) => ({ url: `${base}/category/${c.slug}` })),
    ...slugs.map((s) => ({ url: `${base}/product/${s}` })),
  ];
}
