import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type {
  AttributeField,
  Category,
  Collection,
  DeliveryMode,
  Kiosk,
  KioskOilPrice,
  OilType,
  Paise,
  Product,
  ProductQuery,
  SortKey,
} from "./types";

/**
 * Storefront data-access layer, backed by PostgreSQL via Prisma.
 * Pages import catalogue data only from here and receive plain serialisable
 * view-models (never Prisma rows), so client components stay decoupled from the schema.
 */

export { SORT_OPTIONS, lowestPrice, highestPrice, isSortKey } from "./helpers";
import { highestPrice, lowestPrice } from "./helpers";

const productInclude = {
  category: { select: { slug: true } },
  images: { orderBy: { sortOrder: "asc" as const } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" as const },
    include: { inventory: true },
  },
  related: { select: { slug: true }, where: { status: "PUBLISHED" as const } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toProduct(p: ProductRow): Product {
  const attrs = (p.attributes ?? {}) as Record<string, unknown>;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    categorySlug: p.category.slug,
    subcategory: p.subcategory ?? undefined,
    shortDescription: p.shortDescription ?? "",
    description: p.description,
    gstRateBps: p.gstRateBps,
    requiresColdChain: p.requiresColdChain,
    attributes: Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, String(v)])),
    images: p.images.map((i) => ({ url: i.url, alt: i.alt })),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceInPaise: v.priceMinor,
      compareAtInPaise: v.compareAtMinor ?? undefined,
      weightGrams: v.weightGrams ?? undefined,
      volumeMl: v.volumeMl ?? undefined,
      stock: v.inventory ? Math.max(0, v.inventory.onHand - v.inventory.reserved) : 0,
    })),
    isDemo: p.isDemo,
    refillEligible: p.refillEligible,
    deliveryNote: deliveryNote(p),
    seoTitle: p.seoTitle ?? undefined,
    seoDescription: p.seoDescription ?? undefined,
    relatedSlugs: p.related.map((r) => r.slug),
    createdAt: p.createdAt.toISOString(),
  };
}

function deliveryNote(p: ProductRow): string | undefined {
  const r = p.deliveryRestrictions as { note?: string } | null;
  return r?.note;
}

const PUBLISHED = { status: "PUBLISHED" as const, category: { isActive: true } };

export async function getCategories(): Promise<Category[]> {
  const rows = await db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" } });
  return rows.map(toCategory);
}

export async function getCategory(slug: string): Promise<Category | null> {
  const row = await db.category.findFirst({ where: { slug, isActive: true } });
  return row ? toCategory(row) : null;
}

function toCategory(c: Prisma.CategoryGetPayload<object>): Category {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline ?? "",
    description: c.description ?? "",
    themeKey: c.themeKey ?? "default",
    imageUrl: c.imageUrl ?? "",
    imageAlt: c.imageAlt ?? c.name,
    deliveryMode: c.deliveryMethod as DeliveryMode,
    attributeSchema: (Array.isArray(c.attributeSchema) ? c.attributeSchema : []) as unknown as AttributeField[],
    sortOrder: c.sortOrder,
  };
}

export async function getProducts(query: ProductQuery = {}): Promise<Product[]> {
  const { category, q, sort = "featured", minPrice, maxPrice } = query;
  const needle = q?.trim();
  const where: Prisma.ProductWhereInput = {
    ...PUBLISHED,
    ...(category ? { category: { slug: category, isActive: true } } : {}),
    ...(needle
      ? {
          OR: [
            { name: { contains: needle, mode: "insensitive" } },
            { shortDescription: { contains: needle, mode: "insensitive" } },
            { description: { contains: needle, mode: "insensitive" } },
            { subcategory: { contains: needle, mode: "insensitive" } },
            { category: { name: { contains: needle, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const rows = await db.product.findMany({
    where,
    include: productInclude,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "asc" }],
  });
  let result = rows.filter((r) => r.variants.length > 0).map(toProduct);

  if (minPrice !== undefined) result = result.filter((p) => highestPrice(p) >= minPrice);
  if (maxPrice !== undefined) result = result.filter((p) => lowestPrice(p) <= maxPrice);

  switch (sort) {
    case "price-asc": result.sort((a, b) => lowestPrice(a) - lowestPrice(b)); break;
    case "price-desc": result.sort((a, b) => lowestPrice(b) - lowestPrice(a)); break;
    case "newest": result.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
    case "name": result.sort((a, b) => a.name.localeCompare(b.name)); break;
    default: break;
  }
  return result;
}

export async function getProduct(slug: string): Promise<Product | null> {
  const row = await db.product.findFirst({ where: { slug, ...PUBLISHED }, include: productInclude });
  return row && row.variants.length ? toProduct(row) : null;
}

export async function getRelatedProducts(product: Product): Promise<Product[]> {
  const slugs = product.relatedSlugs ?? [];
  if (!slugs.length) return [];
  const rows = await db.product.findMany({ where: { slug: { in: slugs }, ...PUBLISHED }, include: productInclude });
  return rows.filter((r) => r.variants.length).map(toProduct);
}

export async function getAllProductSlugs(): Promise<string[]> {
  const rows = await db.product.findMany({ where: PUBLISHED, select: { slug: true } });
  return rows.map((r) => r.slug);
}

export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  if (!slugs.length) return [];
  const rows = await db.product.findMany({ where: { slug: { in: slugs }, ...PUBLISHED }, include: productInclude });
  return rows.filter((r) => r.variants.length).map(toProduct);
}

export async function getCollections(opts: { homeOnly?: boolean } = {}): Promise<Collection[]> {
  const rows = await db.collection.findMany({
    where: { isActive: true, ...(opts.homeOnly ? { showOnHome: true } : {}) },
    orderBy: { sortOrder: "asc" },
    include: { products: { orderBy: { sortOrder: "asc" }, include: { product: { select: { slug: true, status: true } } } } },
  });
  return rows.map((c) => ({
    slug: c.slug,
    title: c.title,
    blurb: c.blurb ?? "",
    imageUrl: c.imageUrl ?? "",
    imageAlt: c.imageAlt ?? c.title,
    href: c.href ?? `/collections/${c.slug}`,
    productSlugs: c.products.filter((p) => p.product.status === "PUBLISHED").map((p) => p.product.slug),
  }));
}

export async function getCollection(slug: string) {
  const all = await getCollections();
  return all.find((c) => c.slug === slug) ?? null;
}

const OIL_TYPES: OilType[] = ["groundnut", "sunflower", "coconut", "sesame"];

export async function getKiosks(): Promise<Kiosk[]> {
  const rows = await db.refillKiosk.findMany({
    where: { status: { not: "DISABLED" } },
    orderBy: [{ city: "asc" }, { name: "asc" }],
    include: { products: true },
  });
  // Planned (disabled) kiosks are still listed so the directory can show roll-out; hide only when no rows exist.
  const planned = rows.length ? [] : await db.refillKiosk.findMany({ include: { products: true } });
  return [...rows, ...planned].map((k) => ({
    code: k.code,
    name: k.name,
    city: k.city,
    state: k.state,
    addressLine: `${k.addressLine}, ${k.pincode}`,
    hours: ((k.hours ?? {}) as { text?: string }).text ?? "Hours to be confirmed",
    status: k.isDemo ? "DEMO" : k.status === "ACTIVE" ? "ACTIVE" : k.status === "DISABLED" ? "PLANNED" : "OFFLINE",
    latitude: k.latitude ?? undefined,
    longitude: k.longitude ?? undefined,
    oils: k.products
      .filter((p) => (OIL_TYPES as string[]).includes(p.oilType))
      .map<KioskOilPrice>((p) => ({
        oilType: p.oilType as OilType,
        pricePerLitreInPaise: p.pricePerLitreMinor,
        available: p.isAvailable,
      })),
  }));
}

/** Variant lookup for cart display: re-prices lines from trusted data. */
export async function getVariantsByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db.productVariant.findMany({
    where: { id: { in: ids }, isActive: true, product: PUBLISHED },
    include: { product: { include: productInclude } },
  });
  return rows.map((v) => {
    const product = toProduct(v.product);
    return { product, variant: product.variants.find((x) => x.id === v.id)! };
  }).filter((x) => x.variant);
}
