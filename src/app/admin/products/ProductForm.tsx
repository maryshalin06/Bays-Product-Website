"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveProduct, type ProductInput } from "./actions";
import { Card, adminInput, adminLabel, btn } from "../ui";
import { cn } from "@/lib/cn";

type Category = { id: string; name: string; attributeSchema: { key: string; label: string; required?: boolean }[] };
type VariantRow = { id?: string; name: string; sku: string; price: string; compareAt: string; weightGrams: string; volumeMl: string; onHand: string; lowStockThreshold: string; reserved: number };

export type ProductFormValue = Omit<ProductInput, "variants"> & { variants: VariantRow[] };

const GST = [
  { v: 0, l: "0% (exempt — e.g. fresh milk)" }, { v: 250, l: "2.5%" }, { v: 300, l: "3% (gold / jewellery)" }, { v: 500, l: "5%" },
  { v: 1200, l: "12%" }, { v: 1800, l: "18%" }, { v: 2800, l: "28%" },
];

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const toPaise = (s: string) => Math.round(parseFloat(s || "0") * 100);
const optInt = (s: string) => (s.trim() === "" ? null : Math.max(0, Math.round(Number(s))));

export function ProductForm({ initial, categories, canPublish }: { initial: ProductFormValue; categories: Category[]; canPublish: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [pending, start] = useTransition();
  const [uploadEnabled, setUploadEnabled] = useState(false);
  const [uploading, setUploading] = useState(false);
  const category = categories.find((c) => c.id === v.categoryId);

  useEffect(() => {
    fetch("/api/admin/upload").then((r) => r.json()).then((d) => setUploadEnabled(!!d.enabled)).catch(() => undefined);
  }, []);

  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((s) => ({ ...s, [k]: val }));
  const setVariant = (i: number, patch: Partial<VariantRow>) => setV((s) => ({ ...s, variants: s.variants.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setImg = (i: number, patch: Partial<{ url: string; alt: string }>) => setV((s) => ({ ...s, images: s.images.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const moveImg = (i: number, d: -1 | 1) =>
    setV((s) => {
      const imgs = [...s.images];
      const j = i + d;
      if (j < 0 || j >= imgs.length) return s;
      [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
      return { ...s, images: imgs };
    });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setV((s) => ({ ...s, images: [...s.images, { url: data.url, alt: s.name }] }));
      else toast.error(data.error ?? `Couldn't upload ${file.name}`);
    }
    setUploading(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload: ProductInput = {
      ...v,
      images: v.images.filter((i) => i.url.trim()),
      variants: v.variants.map((r) => ({
        id: r.id, name: r.name, sku: r.sku, priceMinor: toPaise(r.price), compareAtMinor: r.compareAt ? toPaise(r.compareAt) : null,
        weightGrams: optInt(r.weightGrams), volumeMl: optInt(r.volumeMl), onHand: optInt(r.onHand) ?? 0, lowStockThreshold: optInt(r.lowStockThreshold) ?? 5,
      })),
    };
    start(async () => {
      const res = await saveProduct(payload);
      if (res.ok) {
        toast.success("Product saved");
        if (!v.id) router.replace(`/admin/products/${res.id}`);
        else router.refresh();
      } else toast.error(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <Card title="Basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className={adminLabel}>Product name</span>
              <input required value={v.name} onChange={(e) => { set("name", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} className={adminInput} />
            </label>
            <label><span className={adminLabel}>URL name</span>
              <input required value={v.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} className={adminInput} />
              <span className="mt-1 block text-xs text-ink-soft">bays…/product/{v.slug || "…"}</span>
            </label>
            <label><span className={adminLabel}>Product code</span>
              <input required value={v.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="BAY-MSL-TUR" className={adminInput} />
            </label>
            <label><span className={adminLabel}>Category</span>
              <select required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={adminInput}>
                <option value="" disabled>Choose…</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label><span className={adminLabel}>Sub-category (optional)</span>
              <input value={v.subcategory ?? ""} onChange={(e) => set("subcategory", e.target.value)} placeholder="e.g. Ground spices" className={adminInput} />
            </label>
            <label className="sm:col-span-2"><span className={adminLabel}>Short description (shown on product cards)</span>
              <input value={v.shortDescription ?? ""} maxLength={200} onChange={(e) => set("shortDescription", e.target.value)} className={adminInput} />
            </label>
            <label className="sm:col-span-2"><span className={adminLabel}>Full description</span>
              <textarea required rows={6} value={v.description} onChange={(e) => set("description", e.target.value)} className={cn(adminInput, "h-auto py-2")} />
            </label>
          </div>
        </Card>

        <Card title="Sizes, prices & stock" actions={
          <button type="button" className={btn.secondary} onClick={() => setV((s) => ({ ...s, variants: [...s.variants, { name: "", sku: `${s.sku}-${s.variants.length + 1}`, price: "", compareAt: "", weightGrams: "", volumeMl: "", onHand: "0", lowStockThreshold: "5", reserved: 0 }] }))}>
            <Plus aria-hidden className="h-4 w-4" /> Add size
          </button>
        }>
          <p className="mb-3 text-xs text-ink-soft">Prices are in rupees and include GST (MRP). &ldquo;Was&rdquo; price is optional and shows a % off badge.</p>
          <div className="space-y-3">
            {v.variants.map((r, i) => (
              <fieldset key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-forest/10 bg-cream/40 p-3 sm:grid-cols-4">
                <legend className="sr-only">Size {i + 1}</legend>
                <label><span className={adminLabel}>Size name</span><input required value={r.name} onChange={(e) => setVariant(i, { name: e.target.value })} placeholder="250 g" className={adminInput} /></label>
                <label><span className={adminLabel}>SKU</span><input required value={r.sku} onChange={(e) => setVariant(i, { sku: e.target.value.toUpperCase() })} className={adminInput} /></label>
                <label><span className={adminLabel}>Price ₹</span><input required type="number" min="0" step="0.01" value={r.price} onChange={(e) => setVariant(i, { price: e.target.value })} className={adminInput} /></label>
                <label><span className={adminLabel}>Was ₹ (optional)</span><input type="number" min="0" step="0.01" value={r.compareAt} onChange={(e) => setVariant(i, { compareAt: e.target.value })} className={adminInput} /></label>
                <label><span className={adminLabel}>Stock on hand</span><input required type="number" min={r.reserved} step="1" value={r.onHand} onChange={(e) => setVariant(i, { onHand: e.target.value })} className={adminInput} />
                  {r.reserved > 0 && <span className="text-xs text-ink-soft">{r.reserved} held for unpaid orders</span>}
                </label>
                <label><span className={adminLabel}>Low-stock alert at</span><input type="number" min="0" value={r.lowStockThreshold} onChange={(e) => setVariant(i, { lowStockThreshold: e.target.value })} className={adminInput} /></label>
                <label><span className={adminLabel}>Weight (g)</span><input type="number" min="0" value={r.weightGrams} onChange={(e) => setVariant(i, { weightGrams: e.target.value })} className={adminInput} /></label>
                <div className="flex items-end gap-2">
                  <label className="flex-1"><span className={adminLabel}>Volume (ml)</span><input type="number" min="0" value={r.volumeMl} onChange={(e) => setVariant(i, { volumeMl: e.target.value })} className={adminInput} /></label>
                  <button type="button" disabled={v.variants.length === 1} aria-label={`Remove size ${r.name || i + 1}`} onClick={() => setV((s) => ({ ...s, variants: s.variants.filter((_, j) => j !== i) }))} className={cn(btn.danger, "w-10 px-0")}>
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              </fieldset>
            ))}
          </div>
        </Card>

        <Card title="Photos" actions={
          <div className="flex gap-2">
            {uploadEnabled && (
              <label className={cn(btn.secondary, "cursor-pointer")}>
                <ImagePlus aria-hidden className="h-4 w-4" /> {uploading ? "Uploading…" : "Upload"}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
              </label>
            )}
            <button type="button" className={btn.secondary} onClick={() => set("images", [...v.images, { url: "", alt: v.name }])}>Add image link</button>
          </div>
        }>
          {!uploadEnabled && <p className="mb-3 text-xs text-ink-soft">Direct uploads switch on once image storage is connected. Until then, paste an https:// image link.</p>}
          {v.images.length === 0 && <p className="text-sm text-ink-soft">No photos yet. The first photo is the main one.</p>}
          <ul className="space-y-3">
            {v.images.map((img, i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-forest/10 p-2">
                <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-cream-200">
                  {img.url && (img.url.startsWith("/") || img.url.startsWith("https://")) && <Image src={img.url} alt="" fill sizes="80px" className="object-cover" unoptimized />}
                </span>
                <div className="grid flex-1 gap-2">
                  <input value={img.url} onChange={(e) => setImg(i, { url: e.target.value })} placeholder="https://…" aria-label={`Image ${i + 1} link`} className={adminInput} />
                  <input value={img.alt} onChange={(e) => setImg(i, { alt: e.target.value })} placeholder="Describe the photo (for screen readers)" aria-label={`Image ${i + 1} description`} className={adminInput} />
                </div>
                <div className="flex flex-col gap-1">
                  <button type="button" aria-label="Move up" onClick={() => moveImg(i, -1)} className="rounded p-1 hover:bg-forest/10"><ArrowUp aria-hidden className="h-4 w-4" /></button>
                  <button type="button" aria-label="Move down" onClick={() => moveImg(i, 1)} className="rounded p-1 hover:bg-forest/10"><ArrowDown aria-hidden className="h-4 w-4" /></button>
                  <button type="button" aria-label="Remove image" onClick={() => set("images", v.images.filter((_, j) => j !== i))} className="rounded p-1 text-chilli hover:bg-chilli/10"><Trash2 aria-hidden className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {category && category.attributeSchema.length > 0 && (
          <Card title={`${category.name} details`}>
            <p className="mb-3 text-xs text-ink-soft">Fields marked * are required before a real product can be published.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {category.attributeSchema.map((f) => (
                <label key={f.key}><span className={adminLabel}>{f.label}{f.required && " *"}</span>
                  <input value={v.attributes[f.key] ?? ""} onChange={(e) => set("attributes", { ...v.attributes, [f.key]: e.target.value })} className={adminInput} />
                </label>
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-6">
        <Card title="Visibility">
          <label className="block"><span className={adminLabel}>Status</span>
            <select value={v.status} onChange={(e) => set("status", e.target.value as ProductFormValue["status"])} className={adminInput}>
              <option value="DRAFT">Draft — hidden from shoppers</option>
              <option value="PUBLISHED" disabled={!canPublish}>Published — live in the store</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <div className="mt-4 space-y-3 text-sm">
            {([
              ["isFeatured", "Feature on the home page"],
              ["isDemo", "Demo listing (shows a “Demo” badge)"],
              ["refillEligible", "Refill eligible at oil stations"],
              ["requiresColdChain", "Needs cold-chain (chilled) delivery"],
            ] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" checked={v[k]} onChange={(e) => set(k, e.target.checked)} className="h-4 w-4 accent-forest" /> {label}
              </label>
            ))}
          </div>
        </Card>
        <Card title="Tax & delivery">
          <label className="block"><span className={adminLabel}>GST rate</span>
            <select value={v.gstRateBps} onChange={(e) => set("gstRateBps", Number(e.target.value))} className={adminInput}>
              {GST.map((g) => <option key={g.v} value={g.v}>{g.l}</option>)}
            </select>
          </label>
          <label className="mt-3 block"><span className={adminLabel}>HSN code (optional)</span>
            <input value={v.hsnCode ?? ""} onChange={(e) => set("hsnCode", e.target.value)} className={adminInput} />
          </label>
          <label className="mt-3 block"><span className={adminLabel}>Delivery note (optional)</span>
            <input value={v.deliveryNote ?? ""} onChange={(e) => set("deliveryNote", e.target.value)} placeholder="e.g. Insured delivery, signature required" className={adminInput} />
          </label>
          <p className="mt-2 text-xs text-ink-soft">Confirm GST rates and HSN codes with your accountant.</p>
        </Card>
        <div className="sticky bottom-4 flex gap-2 rounded-2xl bg-white/90 p-3 shadow-lg backdrop-blur">
          <button type="submit" disabled={pending} className={cn(btn.primary, "flex-1")}>{pending ? "Saving…" : "Save product"}</button>
          {v.id && v.status === "PUBLISHED" && <Link href={`/product/${v.slug}`} target="_blank" className={btn.secondary}>View</Link>}
        </div>
      </div>
    </form>
  );
}
