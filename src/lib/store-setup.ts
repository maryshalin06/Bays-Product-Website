/**
 * Starting data for a fresh store: the first Super Admin, the five categories with the
 * DEMO catalogue, demo collections, demo refill kiosks and a few placeholder delivery PIN codes.
 * Safe to re-run: everything is upserted by slug / sku / code.
 * Used by `npm run db:seed` (prisma/seed.ts) and by the one-time /setup page.
 */
import bcrypt from "bcryptjs";
import type { DeliveryMethod, PrismaClient } from "../generated/prisma/client";
import { categories, collections, kiosks, products } from "./catalog/fixtures";

/** Placeholder delivery coverage (Bengaluru). Replace from Admin → Delivery areas before launch. */
const DEMO_SERVICE_AREAS = [
  { pincode: "560001", city: "Bengaluru", state: "Karnataka", coldChain: true, deliveryDays: 2 },
  { pincode: "560034", city: "Bengaluru", state: "Karnataka", coldChain: true, deliveryDays: 2 },
  { pincode: "560038", city: "Bengaluru", state: "Karnataka", coldChain: true, deliveryDays: 2 },
  { pincode: "560066", city: "Bengaluru", state: "Karnataka", coldChain: false, deliveryDays: 3 },
  { pincode: "560100", city: "Bengaluru", state: "Karnataka", coldChain: false, deliveryDays: 3 },
];

export async function seedAdmin(db: PrismaClient, admin: { email?: string; password?: string; name?: string }) {
  const email = admin.email?.trim().toLowerCase();
  const password = admin.password;
  if (!email || !password) {
    console.warn("! No admin email/password given — skipping admin user.");
    return;
  }
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`= admin ${email} already exists (password unchanged)`);
    return;
  }
  await db.user.create({
    data: { email, name: admin.name?.trim() || "Store Admin", role: "SUPER_ADMIN", passwordHash: await bcrypt.hash(password, 12), emailVerified: new Date() },
  });
  console.log(`+ admin ${email}`);
}

export async function seedCatalogue(db: PrismaClient) {
  const categoryIds = new Map<string, string>();
  for (const c of categories) {
    const data = {
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      themeKey: c.themeKey,
      iconKey: c.slug,
      imageUrl: c.imageUrl,
      imageAlt: c.imageAlt,
      attributeSchema: c.attributeSchema as object[],
      deliveryMethod: c.deliveryMode as DeliveryMethod,
      requiresColdChain: c.deliveryMode === "COLD_CHAIN",
      sortOrder: c.sortOrder,
    };
    const row = await db.category.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    categoryIds.set(c.slug, row.id);
  }
  console.log(`+ ${categories.length} categories`);

  const productIds = new Map<string, string>();
  for (const [i, p] of products.entries()) {
    const data = {
      name: p.name,
      categoryId: categoryIds.get(p.categorySlug)!,
      subcategory: p.subcategory ?? null,
      shortDescription: p.shortDescription,
      description: p.description,
      status: "PUBLISHED" as const,
      gstRateBps: p.gstRateBps,
      attributes: p.attributes,
      deliveryRestrictions: p.deliveryNote ? { note: p.deliveryNote } : {},
      requiresColdChain: p.categorySlug === "milk",
      refillEligible: !!p.refillEligible,
      isFeatured: i < 4,
      isDemo: p.isDemo,
    };
    const sku = p.variants[0].sku.split("-").slice(0, 3).join("-");
    const row = await db.product.upsert({ where: { slug: p.slug }, create: { slug: p.slug, sku, ...data }, update: data });
    productIds.set(p.slug, row.id);

    await db.productImage.deleteMany({ where: { productId: row.id } });
    await db.productImage.createMany({
      data: p.images.map((img, sortOrder) => ({ productId: row.id, url: img.url, alt: img.alt, sortOrder })),
    });

    for (const [sortOrder, v] of p.variants.entries()) {
      const vData = {
        productId: row.id,
        name: v.name,
        priceMinor: v.priceInPaise,
        compareAtMinor: v.compareAtInPaise ?? null,
        weightGrams: v.weightGrams ?? null,
        volumeMl: v.volumeMl ?? null,
        isDefault: sortOrder === 0,
        sortOrder,
      };
      const variant = await db.productVariant.upsert({
        where: { sku: v.sku },
        create: { id: v.id, sku: v.sku, ...vData },
        update: vData,
      });
      const inv = await db.inventory.findUnique({ where: { variantId: variant.id } });
      if (!inv) {
        await db.inventory.create({ data: { variantId: variant.id, onHand: v.stock } });
        await db.inventoryMovement.create({ data: { variantId: variant.id, delta: v.stock, reason: "RESTOCK", note: "Seed (demo stock)" } });
      }
    }
  }
  // Related products (needs every product to exist first).
  for (const p of products) {
    const related = (p.relatedSlugs ?? []).map((s) => productIds.get(s)).filter((x): x is string => !!x);
    await db.product.update({ where: { slug: p.slug }, data: { related: { set: related.map((id) => ({ id })) } } });
  }
  console.log(`+ ${products.length} demo products`);

  for (const [sortOrder, c] of collections.entries()) {
    const data = { title: c.title, blurb: c.blurb, imageUrl: c.imageUrl, imageAlt: c.imageAlt, href: c.href, sortOrder, showOnHome: true };
    const row = await db.collection.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    await db.collectionProduct.deleteMany({ where: { collectionId: row.id } });
    await db.collectionProduct.createMany({
      data: c.productSlugs
        .map((s, i) => ({ collectionId: row.id, productId: productIds.get(s)!, sortOrder: i }))
        .filter((x) => x.productId),
    });
  }
  console.log(`+ ${collections.length} collections`);
}

export async function seedKiosks(db: PrismaClient) {
  for (const k of kiosks) {
    const data = {
      name: k.name,
      addressLine: k.addressLine,
      city: k.city,
      state: k.state,
      pincode: "000000",
      hours: { text: k.hours },
      status: "MAINTENANCE" as const,
      isDemo: true,
      hardwareApproved: false,
    };
    const row = await db.refillKiosk.upsert({ where: { code: k.code }, create: { code: k.code, ...data }, update: data });
    for (const o of k.oils) {
      await db.refillProduct.upsert({
        where: { kioskId_oilType: { kioskId: row.id, oilType: o.oilType } },
        create: { kioskId: row.id, oilType: o.oilType, pricePerLitreMinor: o.pricePerLitreInPaise, isAvailable: o.available },
        update: { pricePerLitreMinor: o.pricePerLitreInPaise, isAvailable: o.available },
      });
    }
  }
  console.log(`+ ${kiosks.length} demo kiosks`);
}

export async function seedServiceAreas(db: PrismaClient) {
  for (const a of DEMO_SERVICE_AREAS) {
    await db.serviceArea.upsert({ where: { pincode: a.pincode }, create: a, update: {} });
  }
  console.log(`+ ${DEMO_SERVICE_AREAS.length} placeholder delivery PIN codes`);
}

/** Loads everything except the admin user. */
export async function seedStore(db: PrismaClient) {
  await seedCatalogue(db);
  await seedKiosks(db);
  await seedServiceAreas(db);
}
