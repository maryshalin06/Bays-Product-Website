import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertPermission, requirePermission } from "@/lib/auth/guards";
import { audit } from "@/lib/audit";
import { getSettings, saveSetting } from "@/lib/settings";
import { paymentMode } from "@/lib/env";
import { INDIAN_STATES } from "@/lib/validators";
import { AdminHeader, Card, adminInput, adminLabel, btn } from "../ui";

const str = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);

async function saveBusiness(form: FormData) {
  "use server";
  const user = await assertPermission("settings.write");
  const state = str(form, "state");
  const gstin = str(form, "gstin", 15).toUpperCase();
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) redirect("/admin/settings?error=" + encodeURIComponent("That GSTIN doesn't look right (15 characters, e.g. 29ABCDE1234F1Z5)."));
  await saveSetting("business", {
    legalName: str(form, "legalName", 120), gstin, fssai: str(form, "fssai", 20), address: str(form, "address", 400),
    email: str(form, "email", 120), phone: str(form, "phone", 20), grievanceOfficer: str(form, "grievanceOfficer", 300),
    state: (INDIAN_STATES as readonly string[]).includes(state) ? state : "Karnataka",
  });
  await audit({ actorId: user.id, action: "settings.business", entity: "SiteSetting", entityId: "business" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=business");
}

async function saveShipping(form: FormData) {
  "use server";
  const user = await assertPermission("settings.write");
  const rupees = (k: string) => Math.max(0, Math.round(Number(form.get(k) || 0) * 100));
  const settings = await getSettings();
  await saveSetting("shipping", { ...settings.shipping, freeThresholdMinor: rupees("freeThreshold"), flatMinor: rupees("flat") });
  await saveSetting("features", { ...settings.features, guestCheckout: form.get("guestCheckout") === "on" });
  await audit({ actorId: user.id, action: "settings.shipping", entity: "SiteSetting", entityId: "shipping" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=shipping");
}

async function saveAnnouncement(form: FormData) {
  "use server";
  const user = await assertPermission("settings.write");
  const items = str(form, "items", 1000).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 6).map((line) => {
    const [text, href] = line.split("|").map((s) => s.trim());
    return href && href.startsWith("/") ? { text: text.slice(0, 80), href } : { text: text.slice(0, 80) };
  });
  await saveSetting("announcement", { items });
  await audit({ actorId: user.id, action: "settings.announcement", entity: "SiteSetting", entityId: "announcement" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=announcement");
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("settings.write");
  const { ok, error } = await searchParams;
  const s = await getSettings();
  const b = s.business;
  const mode = paymentMode();

  return (
    <>
      <AdminHeader title="Store settings" />
      {ok && <p role="status" className="mb-4 rounded-lg bg-forest-100 px-4 py-2 text-sm font-semibold text-forest">Saved.</p>}
      {error && <p role="alert" className="mb-4 rounded-lg bg-chilli/10 px-4 py-2 text-sm font-semibold text-chilli">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Business details" className="xl:row-span-2">
          <p className="mb-4 text-xs text-ink-soft">Shown in the footer, contact page, policies and order emails. Indian e-commerce rules require your legal name, address, contact details and a grievance officer to be published.</p>
          <form action={saveBusiness} className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className={adminLabel}>Legal business name</span><input name="legalName" defaultValue={b.legalName} className={adminInput} /></label>
            <label><span className={adminLabel}>GSTIN</span><input name="gstin" defaultValue={b.gstin} maxLength={15} className={`${adminInput} uppercase`} /></label>
            <label><span className={adminLabel}>FSSAI licence no.</span><input name="fssai" defaultValue={b.fssai} className={adminInput} /></label>
            <label className="sm:col-span-2"><span className={adminLabel}>Registered address</span><textarea name="address" rows={2} defaultValue={b.address} className={`${adminInput} h-auto py-2`} /></label>
            <label><span className={adminLabel}>Customer email</span><input name="email" type="email" defaultValue={b.email} className={adminInput} /></label>
            <label><span className={adminLabel}>Customer phone</span><input name="phone" defaultValue={b.phone} className={adminInput} /></label>
            <label className="sm:col-span-2"><span className={adminLabel}>State you are registered in (for GST split)</span>
              <select name="state" defaultValue={b.state} className={adminInput}>{INDIAN_STATES.map((st) => <option key={st}>{st}</option>)}</select>
            </label>
            <label className="sm:col-span-2"><span className={adminLabel}>Grievance officer (name, email, phone)</span><textarea name="grievanceOfficer" rows={2} defaultValue={b.grievanceOfficer} className={`${adminInput} h-auto py-2`} /></label>
            <div className="sm:col-span-2"><button className={btn.primary}>Save business details</button></div>
          </form>
        </Card>
        <Card title="Delivery charges & checkout">
          <form action={saveShipping} className="grid gap-3 sm:grid-cols-2">
            <label><span className={adminLabel}>Free delivery above ₹</span><input name="freeThreshold" type="number" min="0" step="1" defaultValue={s.shipping.freeThresholdMinor / 100} className={adminInput} /></label>
            <label><span className={adminLabel}>Delivery charge below that ₹</span><input name="flat" type="number" min="0" step="1" defaultValue={s.shipping.flatMinor / 100} className={adminInput} /></label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="guestCheckout" defaultChecked={s.features.guestCheckout} className="h-4 w-4 accent-forest" /> Allow checkout without an account</label>
            <div className="sm:col-span-2"><button className={btn.primary}>Save</button></div>
          </form>
        </Card>
        <Card title="Announcement bar">
          <form action={saveAnnouncement} className="space-y-3">
            <label className="block"><span className={adminLabel}>One message per line (up to 6). Add “| /link” to make one clickable.</span>
              <textarea name="items" rows={5} defaultValue={s.announcement.items.map((i) => (i.href ? `${i.text} | ${i.href}` : i.text)).join("\n")} className={`${adminInput} h-auto py-2`} />
            </label>
            <button className={btn.primary}>Save</button>
          </form>
        </Card>
        <Card title="Payments">
          <p className="text-sm">
            Mode: <strong>{mode === "razorpay" ? "Razorpay (live keys set)" : mode === "simulated" ? "Test / simulated" : "Off"}</strong>
          </p>
          <p className="mt-2 text-xs text-ink-soft">Razorpay keys are set as environment variables in the hosting dashboard (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID), not here, so they never sit in the database.</p>
        </Card>
      </div>
    </>
  );
}
