import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertPermission, requirePermission } from "@/lib/auth/guards";
import { audit } from "@/lib/audit";
import { INDIAN_STATES, PINCODE_RE } from "@/lib/validators";
import { AdminHeader, Card, adminInput, adminLabel, btn, td, th } from "../ui";

async function addAreas(form: FormData) {
  "use server";
  const user = await assertPermission("settings.write");
  const pins = String(form.get("pincodes") ?? "").split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const city = String(form.get("city") ?? "").trim().slice(0, 60);
  const state = String(form.get("state") ?? "");
  const days = Math.min(30, Math.max(1, Number(form.get("deliveryDays")) || 4));
  const coldChain = form.get("coldChain") === "on";
  const bad = pins.filter((p) => !PINCODE_RE.test(p));
  if (!pins.length || !city || !(INDIAN_STATES as readonly string[]).includes(state)) redirect("/admin/delivery?error=" + encodeURIComponent("Enter PIN codes, a city and a state."));
  if (bad.length) redirect("/admin/delivery?error=" + encodeURIComponent(`Not valid PIN codes: ${bad.slice(0, 5).join(", ")}`));
  for (const pincode of new Set(pins)) {
    await db.serviceArea.upsert({ where: { pincode }, create: { pincode, city, state, deliveryDays: days, coldChain }, update: { city, state, deliveryDays: days, coldChain, isActive: true } });
  }
  await audit({ actorId: user.id, action: "delivery.add", entity: "ServiceArea", metadata: { count: pins.length, city } });
  revalidatePath("/admin/delivery");
  redirect(`/admin/delivery?ok=${pins.length}`);
}

async function toggleArea(form: FormData) {
  "use server";
  const user = await assertPermission("settings.write");
  const pincode = String(form.get("pincode"));
  const action = String(form.get("action"));
  if (action === "delete") await db.serviceArea.delete({ where: { pincode } }).catch(() => undefined);
  else await db.serviceArea.update({ where: { pincode }, data: { isActive: action === "enable" } }).catch(() => undefined);
  await audit({ actorId: user.id, action: `delivery.${action}`, entity: "ServiceArea", entityId: pincode });
  revalidatePath("/admin/delivery");
}

export default async function DeliveryPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("settings.write");
  const { ok, error } = await searchParams;
  const areas = await db.serviceArea.findMany({ orderBy: [{ state: "asc" }, { city: "asc" }, { pincode: "asc" }] });

  return (
    <>
      <AdminHeader title="Delivery areas" intro="Customers can only check out to PIN codes listed here. Chilled items (milk) also need cold-chain switched on." />
      {ok && <p role="status" className="mb-4 rounded-lg bg-forest-100 px-4 py-2 text-sm font-semibold text-forest">Saved {ok} PIN code{ok === "1" ? "" : "s"}.</p>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-chilli/10 px-4 py-2 text-sm font-semibold text-chilli">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_1.6fr]">
        <Card title="Add PIN codes">
          <form action={addAreas} className="space-y-3">
            <label className="block"><span className={adminLabel}>PIN codes</span>
              <textarea name="pincodes" rows={4} required placeholder="560001, 560002, 560003…" className={`${adminInput} h-auto py-2`} />
              <span className="text-xs text-ink-soft">Separate with commas, spaces or new lines. Existing ones are updated.</span>
            </label>
            <label className="block"><span className={adminLabel}>City</span><input name="city" required className={adminInput} /></label>
            <label className="block"><span className={adminLabel}>State</span>
              <select name="state" required defaultValue="" className={adminInput}>
                <option value="" disabled>Choose…</option>
                {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="block"><span className={adminLabel}>Delivery time (days)</span><input name="deliveryDays" type="number" min={1} max={30} defaultValue={4} className={adminInput} /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="coldChain" className="h-4 w-4 accent-forest" /> Cold-chain available (can deliver milk)</label>
            <button className={btn.primary}>Save PIN codes</button>
          </form>
        </Card>
        <Card title={`${areas.length} PIN code${areas.length === 1 ? "" : "s"}`} className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-forest/10"><th className={th}>PIN</th><th className={th}>City</th><th className={th}>Days</th><th className={th}>Chilled</th><th className={th}>Status</th><th className={th}></th></tr></thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.pincode} className="border-b border-forest/5">
                  <td className={`${td} font-mono`}>{a.pincode}</td>
                  <td className={td}>{a.city}<span className="block text-xs text-ink-soft">{a.state}</span></td>
                  <td className={td}>{a.deliveryDays}</td>
                  <td className={td}>{a.coldChain ? "Yes" : "No"}</td>
                  <td className={td}>{a.isActive ? <span className="font-semibold text-forest">Active</span> : <span className="text-ink-soft">Paused</span>}</td>
                  <td className={td}>
                    <form action={toggleArea} className="flex gap-1">
                      <input type="hidden" name="pincode" value={a.pincode} />
                      <button name="action" value={a.isActive ? "disable" : "enable"} className="rounded px-2 py-1 text-xs font-bold text-forest hover:bg-forest/10">{a.isActive ? "Pause" : "Resume"}</button>
                      <button name="action" value="delete" className="rounded px-2 py-1 text-xs font-bold text-chilli hover:bg-chilli/10">Delete</button>
                    </form>
                  </td>
                </tr>
              ))}
              {areas.length === 0 && <tr><td className={td} colSpan={6}>No delivery areas yet.</td></tr>}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
