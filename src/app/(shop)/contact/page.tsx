import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { Container, Notice, PageTitle } from "@/components/shop/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const { business } = await getSettings();
  const items = [
    business.email && { icon: Mail, label: "Email", value: business.email, href: `mailto:${business.email}` },
    business.phone && { icon: Phone, label: "Phone", value: business.phone, href: `tel:${business.phone.replace(/\s/g, "")}` },
    business.address && { icon: MapPin, label: "Address", value: business.address },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  return (
    <Container className="max-w-3xl">
      <PageTitle eyebrow="Help" title="Contact us" intro="Questions about an order, a product or a refill station? We're happy to help." />
      {items.length === 0 ? (
        <Notice tone="warn">Contact details will be published here soon.</Notice>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map(({ icon: Icon, label, value, href }) => (
            <li key={label} className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-soft)]">
              <Icon aria-hidden className="h-6 w-6 text-forest" />
              <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">{label}</p>
              {href ? <a href={href} className="mt-1 block font-bold text-forest underline-offset-4 hover:underline">{value}</a> : <p className="mt-1 whitespace-pre-line font-bold text-forest">{value}</p>}
            </li>
          ))}
        </ul>
      )}
      {business.grievanceOfficer && (
        <section className="mt-10 rounded-[var(--radius-card)] border border-forest/10 bg-white/60 p-6 text-sm">
          <h2 className="font-display text-lg font-extrabold text-forest">Grievance officer</h2>
          <p className="mt-1 whitespace-pre-line">{business.grievanceOfficer}</p>
        </section>
      )}
    </Container>
  );
}
