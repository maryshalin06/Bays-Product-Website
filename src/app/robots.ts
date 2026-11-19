import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/setup", "/api/", "/checkout", "/account", "/order/"] }],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
