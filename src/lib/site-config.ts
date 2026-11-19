import { formatPaise } from "@/lib/format";

/**
 * Site-wide, admin-configurable content. Once the database is wired these
 * values move to the `SiteSetting` table and are edited from /admin
 * (Marketing → Announcement bar). Nothing here is a verified business claim:
 * delivery and quality statements need owner approval before launch.
 */
export const siteConfig = {
  name: "Bay's",
  tagline: "Goodness for everyday life",
  description:
    "Bay's is a contemporary Indian brand for everyday essentials, heritage and craftsmanship: masala, milk, oils, jewels and silks.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  freeShippingThresholdInPaise: 49900,
  /** Flat fee below the threshold. Placeholder until shipping rules are confirmed. */
  flatShippingInPaise: 5900,
  announcement: {
    items: [
      { text: "Goodness for everyday life" },
      { text: `Free delivery above ${formatPaise(49900)}` },
      { text: "Quality-focused products" },
      { text: "A more sustainable tomorrow" },
      { text: "Store locator", href: "/refill#kiosks" },
    ],
  },
  nav: [
    { label: "Masala", href: "/category/masala" },
    { label: "Milk", href: "/category/milk" },
    { label: "Oils", href: "/category/oils" },
    { label: "Jewels", href: "/category/jewels" },
    { label: "Silks", href: "/category/silks" },
    { label: "Our Story", href: "/our-story" },
  ],
  social: [
    // Add real handles in admin; hidden until set.
  ] as { label: string; href: string }[],
  contact: {
    email: "",
    phone: "",
    address: "",
  },
};
