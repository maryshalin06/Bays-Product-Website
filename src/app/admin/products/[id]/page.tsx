import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { AdminHeader, Card, td, th } from "../../ui";
import { ProductForm, type ProductFormValue } from "../ProductForm";

const rupees = (p: number | null | undefined) => (p == null ? "" : (p / 100).toFixed(2).replace(/\.00$/, ""));

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePermission("products.read");
  const { id } = await params;
  const isNew = id === "new";
  const [categories, product] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    isNew
      ? null
      : db.product.findUnique({
          where: { id },
          include: {
            images: { orderBy: { sortOrder: "asc" } },
            variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { inventory: true } },
          },
        }),
  ]);
  if (!isNew && !product) notFound();
  const movements = product
    ? await db.inventoryMovement.findMany({ where: { variant: { productId: product.id } }, orderBy: { createdAt: "desc" }, take: 15, include: { variant: { select: { name: true } } } })
    : [];

  const initial: ProductFormValue = product
    ? {
        id: product.id, name: product.name, slug: product.slug, sku: product.sku, categoryId: product.categoryId,
        subcategory: product.subcategory ?? "", shortDescription: product.shortDescription ?? "", description: product.description,
        status: product.status, gstRateBps: product.gstRateBps, hsnCode: product.hsnCode ?? "", isFeatured: product.isFeatured,
        isDemo: product.isDemo, refillEligible: product.refillEligible, requiresColdChain: product.requiresColdChain,
        deliveryNote: ((product.deliveryRestrictions as { note?: string }) ?? {}).note ?? "",
        attributes: Object.fromEntries(Object.entries((product.attributes as Record<string, unknown>) ?? {}).map(([k, val]) => [k, String(val)])),
        images: product.images.map((i) => ({ url: i.url, alt: i.alt })),
        variants: product.variants.map((r) => ({
          id: r.id, name: r.name, sku: r.sku, price: rupees(r.priceMinor), compareAt: rupees(r.compareAtMinor),
          weightGrams: r.weightGrams?.toString() ?? "", volumeMl: r.volumeMl?.toString() ?? "",
          onHand: String(r.inventory?.onHand ?? 0), lowStockThreshold: String(r.inventory?.lowStockThreshold ?? 5), reserved: r.inventory?.reserved ?? 0,
        })),
      }
    : {
        name: "", slug: "", sku: "", categoryId: "", subcategory: "", shortDescription: "", description: "", status: "DRAFT",
        gstRateBps: 500, hsnCode: "", isFeatured: false, isDemo: false, refillEligible: false, requiresColdChain: false, deliveryNote: "",
        attributes: {}, images: [],
        variants: [{ name: "", sku: "", price: "", compareAt: "", weightGrams: "", volumeMl: "", onHand: "0", lowStockThreshold: "5", reserved: 0 }],
      };

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/admin/products" className="font-bold text-forest hover:underline">← Products</Link></p>
      <AdminHeader title={isNew ? "Add product" : product!.name} />
      <ProductForm
        initial={initial}
        canPublish={can(user.role, "products.publish")}
        categories={categories.map((c) => ({ id: c.id, name: c.name, attributeSchema: (Array.isArray(c.attributeSchema) ? c.attributeSchema : []) as unknown as { key: string; label: string; required?: boolean }[] }))}
      />
      {movements.length > 0 && (
        <Card title="Recent stock changes" className="mt-6 overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-forest/10"><th className={th}>When</th><th className={th}>Size</th><th className={th}>Change</th><th className={th}>Reason</th></tr></thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-b border-forest/5 last:border-0">
                  <td className={td}>{m.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</td>
                  <td className={td}>{m.variant.name}</td>
                  <td className={`${td} font-bold ${m.delta < 0 ? "text-chilli" : "text-forest"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</td>
                  <td className={td}>{m.reason.toLowerCase().replace(/_/g, " ")}{m.note ? ` — ${m.note}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
