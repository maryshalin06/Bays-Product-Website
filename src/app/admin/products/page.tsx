import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth/guards";
import { formatPaise } from "@/lib/format";
import { AdminHeader, Badge, Card, btn, td, th } from "../ui";

const STATUS_TONE = { PUBLISHED: "bg-forest-100 text-forest", DRAFT: "bg-cream-300 text-forest", ARCHIVED: "bg-chilli/10 text-chilli" } as const;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  await requirePermission("products.read");
  const { q, category } = await searchParams;
  const [categories, products] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.product.findMany({
      where: {
        ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
        ...(category ? { category: { slug: category } } : {}),
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { inventory: true } },
      },
    }),
  ]);

  return (
    <>
      <AdminHeader
        title="Products & stock"
        intro={`${products.length} product${products.length === 1 ? "" : "s"}`}
        actions={<Link href="/admin/products/new" className={btn.primary}><Plus aria-hidden className="h-4 w-4" /> Add product</Link>}
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or SKU" aria-label="Search products" className="h-10 w-64 rounded-lg border border-forest/20 bg-white px-3 text-sm" />
        <select name="category" defaultValue={category ?? ""} aria-label="Category" className="h-10 rounded-lg border border-forest/20 bg-white px-3 text-sm">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <button className={btn.secondary}>Filter</button>
      </form>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-forest/10"><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Status</th><th className={th}>Price</th><th className={th}>In stock</th></tr></thead>
          <tbody>
            {products.map((p) => {
              const stock = p.variants.reduce((n, v) => n + Math.max(0, (v.inventory?.onHand ?? 0) - (v.inventory?.reserved ?? 0)), 0);
              const prices = p.variants.map((v) => v.priceMinor);
              return (
                <tr key={p.id} className="border-b border-forest/5 last:border-0 hover:bg-cream/50">
                  <td className={td}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream-200">
                        {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                      <span>
                        <span className="block font-bold text-forest hover:underline">{p.name}</span>
                        <span className="text-xs text-ink-soft">{p.sku} · {p.variants.length} size{p.variants.length === 1 ? "" : "s"}</span>
                      </span>
                    </Link>
                  </td>
                  <td className={td}>{p.category.name}</td>
                  <td className={td}>
                    <Badge className={STATUS_TONE[p.status]}>{p.status.toLowerCase()}</Badge>
                    {p.isDemo && <Badge className="ml-1 bg-turmeric/30 text-forest">demo</Badge>}
                  </td>
                  <td className={td}>{prices.length ? (Math.min(...prices) === Math.max(...prices) ? formatPaise(prices[0]) : `${formatPaise(Math.min(...prices))} – ${formatPaise(Math.max(...prices))}`) : "—"}</td>
                  <td className={td}><span className={stock === 0 ? "font-bold text-chilli" : ""}>{stock}</span></td>
                </tr>
              );
            })}
            {products.length === 0 && <tr><td className={td} colSpan={5}>No products found.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  );
}
