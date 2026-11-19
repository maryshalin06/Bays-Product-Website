import { cache } from "react";
import { db } from "@/lib/db";
import { siteConfig } from "@/lib/site-config";
import { formatPaise } from "@/lib/format";

export interface AnnouncementItem { text: string; href?: string }
export interface BusinessInfo {
  legalName: string; gstin: string; fssai: string; address: string; email: string; phone: string;
  /** State the seller is registered in — drives CGST/SGST vs IGST split. */
  state: string; grievanceOfficer: string;
}
export interface ShippingSettings { freeThresholdMinor: number; flatMinor: number; gstRateBps: number }
export interface SocialLink { label: string; href: string }

export interface SiteSettings {
  announcement: { items: AnnouncementItem[] };
  shipping: ShippingSettings;
  business: BusinessInfo;
  social: SocialLink[];
  seo: { titleTemplate: string; defaultDescription: string };
  /** Collections ("Everyday essentials" etc.) toggles */
  features: { reviews: boolean; guestCheckout: boolean };
}

export function defaultSettings(): SiteSettings {
  const shipping: ShippingSettings = {
    freeThresholdMinor: siteConfig.freeShippingThresholdInPaise,
    flatMinor: siteConfig.flatShippingInPaise,
    gstRateBps: 1800,
  };
  return {
    announcement: {
      items: [
        { text: "Goodness for everyday life" },
        { text: `Free delivery above ${formatPaise(shipping.freeThresholdMinor)}` },
        { text: "Quality-focused products" },
        { text: "A more sustainable tomorrow" },
        { text: "Store locator", href: "/refill#kiosks" },
      ],
    },
    shipping,
    business: { legalName: "", gstin: "", fssai: "", address: "", email: "", phone: "", state: "Karnataka", grievanceOfficer: "" },
    social: [],
    seo: { titleTemplate: "%s | Bay's", defaultDescription: siteConfig.description },
    features: { reviews: true, guestCheckout: true },
  };
}

/** Loads settings from the DB, falling back to defaults per key. Request-scoped cache. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  const defaults = defaultSettings();
  try {
    const rows = await db.siteSetting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value as unknown]));
    const merge = <T extends object>(key: keyof SiteSettings, base: T): T => {
      const v = map.get(key as string);
      return v && typeof v === "object" && !Array.isArray(v) ? { ...base, ...(v as object) } : base;
    };
    return {
      announcement: merge("announcement", defaults.announcement),
      shipping: merge("shipping", defaults.shipping),
      business: merge("business", defaults.business),
      social: Array.isArray(map.get("social")) ? (map.get("social") as SocialLink[]) : defaults.social,
      seo: merge("seo", defaults.seo),
      features: merge("features", defaults.features),
    };
  } catch {
    return defaults;
  }
});

export async function saveSetting(key: keyof SiteSettings, value: unknown) {
  const json = value as object;
  await db.siteSetting.upsert({ where: { key }, create: { key, value: json }, update: { value: json } });
}
