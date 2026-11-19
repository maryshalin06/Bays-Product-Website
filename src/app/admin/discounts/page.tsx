import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { assertPermission, requirePermission } from "@/lib/auth/guards";
import { audit } from "@/lib/audit";
import { formatPaise } from "@/lib/format";
import { AdminHeader, Badge, Card, adminInput, adminLabel, btn, td, th } from "../ui";

const schema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Code: 3–20 capital letters or numbers"),
  description: z.string().trim().max(120),
  type: z.enum(["PERCENT", "FIXED", "FREE_SHIPPING"]),
  value: z.coerce.number().min(0).max(100000),
  minSubtotal: z.coerce.number().min(0).max(1000000),
  maxUses: z.string().trim(),
  endsAt: z.string().trim(),
});

async function createDiscount(form: FormData) {
  "use server";
  const user = await assertPermission("discounts.write");
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/admin/discounts?error=" + encodeURIComponent(parsed.error.issues[0].message));
  const d = parsed.data;
  if (d.type === "PERCENT" && (d.value <= 0 || d.value > 90)) redirect("/admin/discounts?error=" + encodeURIComponent("Percent off must be between 1 and 90."));
  if (d.type === "FIXED" && d.value <= 0) redirect("/admin/discounts?error=" + encodeURIComponent("Enter the rupee amount off."));
  try {
    await db.discount.create({
      data: {
        code: d.code, description: d.description || null, type: d.type,
        value: d.type === "PERCENT" ? Math.round(d.value * 100) : d.type === "FIXED" ? Math.round(d.value * 100) : 0,
        minSubtotalMinor: Math.round(d.minSubtotal * 100),
        maxUses: d.maxUses ? Math.max(1, parseInt(d.maxUses, 10)) : null,
        endsAt: d.endsAt ? new Date(`${d.endsAt}T23:59:59+05:30`) : null,
        categoryIds: [],
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") redirect("/admin/discounts?error=" + encodeURIComponent("That code already exists."));
    throw e;
  }
  await audit({ actorId: user.id, action: "discount.create", entity: "Discount", entityId: d.code });
  revalidatePath("/admin/discounts");
  redirect("/admin/discounts?ok=1");
}

async function toggleDiscount(form: FormData) {
  "use server";
  const user = await assertPermission("discounts.write");
  const id = String(form.get("id"));
  const d = await db.discount.findUnique({ where: { id } });
  if (d) {
    await db.discount.update({ where: { id }, data: { isActive: !d.isActive } });
    await audit({ actorId: user.id, action: d.isActive ? "discount.disable" : "discount.enable", entity: "Discount", entityId: d.code });
  }
  revalidatePath("/admin/discounts");
}

export default async function DiscountsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("discounts.write");
  const { ok, error } = await searchParams;
  const discounts = await db.discount.findMany({ orderBy: { createdAt: "desc" } });
  const describe = (d: (typeof discounts)[number]) =>
    d.type === "PERCENT" ? `${d.value / 100}% off` : d.type === "FIXED" ? `${formatPaise(d.value)} off` : "Free delivery";

  return (
    <>
      <AdminHeader title="Discount codes" />
      {ok && <p role="status" className="mb-4 rounded-lg bg-forest-100 px-4 py-2 text-sm font-semibold text-forest">Discount code created.</p>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-chilli/10 px-4 py-2 text-sm font-semibold text-chilli">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_1.6fr]">
        <Card title="New code">
          <form action={createDiscount} className="space-y-3">
            <label className="block"><span className={adminLabel}>Code</span><input name="code" required placeholder="DIWALI10" className={`${adminInput} uppercase`} /></label>
            <label className="block"><span className={adminLabel}>Description (internal)</span><input name="description" className={adminInput} /></label>
            <label className="block"><span className={adminLabel}>Type</span>
              <select name="type" className={adminInput}>
                <option value="PERCENT">Percent off</option>
                <option value="FIXED">Rupees off</option>
                <option value="FREE_SHIPPING">Free delivery</option>
              </select>
            </label>
            <label className="block"><span className={adminLabel}>Amount (% or ₹)</span><input name="value" type="number" min="0" step="0.01" defaultValue={10} className={adminInput} /></label>
            <label className="block"><span className={adminLabel}>Minimum order ₹</span><input name="minSubtotal" type="number" min="0" defaultValue={0} className={adminInput} /></label>
            <label className="block"><span className={adminLabel}>Total uses allowed (blank = unlimited)</span><input name="maxUses" type="number" min="1" className={adminInput} /></label>
            <label className="block"><span className={adminLabel}>Expires on (optional)</span><input name="endsAt" type="date" className={adminInput} /></label>
            <button className={btn.primary}>Create code</button>
          </form>
        </Card>
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-forest/10"><th className={th}>Code</th><th className={th}>Offer</th><th className={th}>Used</th><th className={th}>Expires</th><th className={th}>Status</th><th className={th}></th></tr></thead>
            <tbody>
              {discounts.map((d) => (
                <tr key={d.id} className="border-b border-forest/5">
                  <td className={`${td} font-mono font-bold`}>{d.code}<span className="block font-sans text-xs font-normal text-ink-soft">{d.description}</span></td>
                  <td className={td}>{describe(d)}{d.minSubtotalMinor > 0 && <span className="block text-xs text-ink-soft">on {formatPaise(d.minSubtotalMinor)}+</span>}</td>
                  <td className={td}>{d.usedCount}{d.maxUses ? ` / ${d.maxUses}` : ""}</td>
                  <td className={td}>{d.endsAt ? d.endsAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : "—"}</td>
                  <td className={td}><Badge className={d.isActive ? "bg-forest-100 text-forest" : "bg-cream-300 text-ink-soft"}>{d.isActive ? "Active" : "Off"}</Badge></td>
                  <td className={td}><form action={toggleDiscount}><input type="hidden" name="id" value={d.id} /><button className="text-xs font-bold text-forest underline">{d.isActive ? "Turn off" : "Turn on"}</button></form></td>
                </tr>
              ))}
              {discounts.length === 0 && <tr><td className={td} colSpan={6}>No discount codes yet.</td></tr>}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
