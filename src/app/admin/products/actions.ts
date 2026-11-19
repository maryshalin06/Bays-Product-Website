"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertPermission, ForbiddenError } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { Prisma } from "@/generated/prisma/client";

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const skuRe = /^[A-Z0-9][A-Z0-9-]{1,40}$/;
const money = z.number().int().min(0).max(100_000_000);

const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Every size needs a name").max(60),
  sku: z.string().trim().toUpperCase().regex(skuRe, "SKUs use capital letters, numbers and dashes"),
  priceMinor: money,
  compareAtMinor: money.nullable(),
  weightGrams: z.number().int().min(0).max(1_000_000).nullable(),
  volumeMl: z.number().int().min(0).max(1_000_000).nullable(),
  onHand: z.number().int().min(0).max(1_000_000),
  lowStockThreshold: z.number().int().min(0).max(10_000),
});

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(slugRe, "URL name: lowercase letters, numbers and dashes"),
  sku: z.string().trim().toUpperCase().regex(skuRe, "Product code: capital letters, numbers and dashes"),
  categoryId: z.string().min(1, "Choose a category"),
  subcategory: z.string().trim().max(60).optional().default(""),
  shortDescription: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().min(10, "Add a description (at least a sentence)").max(5000),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  gstRateBps: z.number().int().refine((v) => [0, 250, 300, 500, 1200, 1800, 2800].includes(v), "Choose a GST rate"),
  hsnCode: z.string().trim().max(12).optional().default(""),
  isFeatured: z.boolean(),
  isDemo: z.boolean(),
  refillEligible: z.boolean(),
  requiresColdChain: z.boolean(),
  deliveryNote: z.string().trim().max(200).optional().default(""),
  attributes: z.record(z.string(), z.string().trim().max(500)),
  images: z.array(z.object({ url: z.string().trim().min(1).max(500).refine((u) => u.startsWith("/") || u.startsWith("https://"), "Image links must start with https://"), alt: z.string().trim().max(160) })).max(12),
  variants: z.array(variantSchema).min(1, "Add at least one size / variant"),
});

export type ProductInput = z.input<typeof productSchema>;
export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  let user;
  try {
    user = await assertPermission("products.write");
  } catch (e) {
    if (e instanceof ForbiddenError) return { ok: false, error: e.message };
    throw e;
  }
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return { ok: false, error: `${i.path.join(" → ") || "Form"}: ${i.message}` };
  }
  const p = parsed.data;
  if (p.status === "PUBLISHED" && !can(user.role, "products.publish")) return { ok: false, error: "You don't have permission to publish products." };
  if (new Set(p.variants.map((v) => v.sku)).size !== p.variants.length) return { ok: false, error: "Two sizes share the same SKU." };

  // Category-required attributes must be filled before publishing.
  const category = await db.category.findUnique({ where: { id: p.categoryId } });
  if (!category) return { ok: false, error: "Category not found." };
  if (p.status === "PUBLISHED" && !p.isDemo) {
    const required = ((category.attributeSchema as { key: string; label: string; required?: boolean }[]) ?? []).filter((f) => f.required);
    const missing = required.filter((f) => !p.attributes[f.key]?.trim());
    if (missing.length) return { ok: false, error: `Before publishing, fill in: ${missing.map((m) => m.label).join(", ")}.` };
    if (!p.images.length) return { ok: false, error: "Add at least one photo before publishing." };
  }

  const data = {
    name: p.name, slug: p.slug, sku: p.sku, categoryId: p.categoryId, subcategory: p.subcategory || null,
    shortDescription: p.shortDescription || null, description: p.description, status: p.status, gstRateBps: p.gstRateBps,
    hsnCode: p.hsnCode || null, isFeatured: p.isFeatured, isDemo: p.isDemo, refillEligible: p.refillEligible,
    requiresColdChain: p.requiresColdChain,
    attributes: Object.fromEntries(Object.entries(p.attributes).filter(([, v]) => v)),
  };

  try {
    const id = await db.$transaction(async (tx) => {
      const existing = p.id ? await tx.product.findUnique({ where: { id: p.id }, include: { variants: { include: { inventory: true } } } }) : null;
      if (p.id && !existing) throw new Error("Product not found.");
      const restrictions = { ...((existing?.deliveryRestrictions as object) ?? {}), note: p.deliveryNote || undefined };
      const product = existing
        ? await tx.product.update({ where: { id: existing.id }, data: { ...data, deliveryRestrictions: restrictions } })
        : await tx.product.create({ data: { ...data, deliveryRestrictions: restrictions } });

      await tx.productImage.deleteMany({ where: { productId: product.id } });
      if (p.images.length) {
        await tx.productImage.createMany({ data: p.images.map((img, sortOrder) => ({ productId: product.id, url: img.url, alt: img.alt || p.name, sortOrder })) });
      }

      const keep = new Set<string>();
      for (const [sortOrder, v] of p.variants.entries()) {
        const vData = {
          name: v.name, sku: v.sku, priceMinor: v.priceMinor, compareAtMinor: v.compareAtMinor && v.compareAtMinor > v.priceMinor ? v.compareAtMinor : null,
          weightGrams: v.weightGrams, volumeMl: v.volumeMl, sortOrder, isDefault: sortOrder === 0, isActive: true,
        };
        const prev = v.id ? existing?.variants.find((x) => x.id === v.id) : undefined;
        const variant = prev
          ? await tx.productVariant.update({ where: { id: prev.id }, data: vData })
          : await tx.productVariant.create({ data: { ...vData, productId: product.id } });
        keep.add(variant.id);

        const inv = prev?.inventory;
        if (!inv) {
          await tx.inventory.create({ data: { variantId: variant.id, onHand: v.onHand, lowStockThreshold: v.lowStockThreshold } });
          if (v.onHand) await tx.inventoryMovement.create({ data: { variantId: variant.id, delta: v.onHand, reason: "RESTOCK", actorId: user.id, note: "Initial stock" } });
        } else {
          if (v.onHand < inv.reserved) throw new Error(`${v.name}: stock can't go below ${inv.reserved} (reserved by unpaid orders).`);
          await tx.inventory.update({ where: { id: inv.id }, data: { onHand: v.onHand, lowStockThreshold: v.lowStockThreshold } });
          const delta = v.onHand - inv.onHand;
          if (delta) await tx.inventoryMovement.create({ data: { variantId: variant.id, delta, reason: delta > 0 ? "RESTOCK" : "ADJUSTMENT", actorId: user.id, note: "Admin stock edit" } });
        }
      }
      // Removed sizes are deactivated, not deleted, so past orders keep their history.
      const removed = (existing?.variants ?? []).filter((v) => !keep.has(v.id)).map((v) => v.id);
      if (removed.length) await tx.productVariant.updateMany({ where: { id: { in: removed } }, data: { isActive: false } });
      return product.id;
    });
    await audit({ actorId: user.id, action: p.id ? "product.update" : "product.create", entity: "Product", entityId: id, metadata: { name: p.name, status: p.status } });
    revalidatePath("/", "layout");
    return { ok: true, id };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const target = String((e.meta as { target?: unknown } | undefined)?.target ?? "");
      return { ok: false, error: target.includes("slug") ? "Another product already uses that URL name." : "That SKU / product code is already used by another product." };
    }
    if (e instanceof Error && !(e instanceof Prisma.PrismaClientKnownRequestError)) return { ok: false, error: e.message };
    throw e;
  }
}
