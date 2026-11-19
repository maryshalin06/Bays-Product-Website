import Link from "next/link";
import { Wordmark, Tagline } from "@/components/brand/Logo";
import { getSettings } from "@/lib/settings";
import { NewsletterForm } from "./NewsletterForm";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "Masala", href: "/category/masala" },
      { label: "Milk", href: "/category/milk" },
      { label: "Oils", href: "/category/oils" },
      { label: "Jewels", href: "/category/jewels" },
      { label: "Silks", href: "/category/silks" },
      { label: "Oil refill", href: "/refill" },
    ],
  },
  {
    title: "Customer service",
    links: [
      { label: "My account", href: "/account" },
      { label: "Track an order", href: "/track" },
      { label: "Shipping & returns", href: "/legal/shipping-returns" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Our story", href: "/our-story" },
      { label: "Privacy policy", href: "/legal/privacy" },
      { label: "Terms & conditions", href: "/legal/terms" },
    ],
  },
];

export async function Footer() {
  const { business, social } = await getSettings();
  const contact = { email: business.email, phone: business.phone, address: business.address };
  return (
    <footer className="mt-24 bg-forest text-cream">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_2fr]">
        <div className="space-y-6">
          <div>
            <Wordmark tone="light" className="text-6xl" />
            <Tagline tone="light" className="mt-2" />
          </div>
          <NewsletterForm />
          {social.length > 0 && (
            <ul className="flex gap-3" aria-label="Social links">
              {social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} rel="noopener noreferrer" className="underline underline-offset-4">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-4 font-sans text-xs font-bold uppercase tracking-[0.22em] text-turmeric">
                {col.title}
              </h2>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[0.95rem] text-cream/90 hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-cream/15">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-cream/75 sm:px-6 md:flex-row md:justify-between">
          <p>
            © {new Date().getFullYear()} {business.legalName || "Bay's"}. All rights reserved.{business.gstin && ` GSTIN ${business.gstin}.`}{business.fssai && ` FSSAI ${business.fssai}.`}
          </p>
          <p>
            {contact.email || contact.phone || contact.address
              ? [contact.email, contact.phone, contact.address].filter(Boolean).join(" · ")
              : null}
          </p>
        </div>
      </div>
    </footer>
  );
}
