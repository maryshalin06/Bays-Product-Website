import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { requirePermission } from "@/lib/auth/guards";
import { can, ROLE_LABEL, type Permission } from "@/lib/rbac";
import { AdminNav } from "./AdminNav";
import { Toaster } from "sonner";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | Bay's" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV: { href: string; label: string; perm: Permission }[] = [
  { href: "/admin", label: "Dashboard", perm: "dashboard.view" },
  { href: "/admin/orders", label: "Orders", perm: "orders.read" },
  { href: "/admin/products", label: "Products & stock", perm: "products.read" },
  { href: "/admin/discounts", label: "Discount codes", perm: "discounts.write" },
  { href: "/admin/delivery", label: "Delivery areas", perm: "settings.write" },
  { href: "/admin/settings", label: "Store settings", perm: "settings.write" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePermission("dashboard.view");
  const items = NAV.filter((n) => can(user.role, n.perm)).map(({ href, label }) => ({ href, label }));
  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f1e8] lg:flex-row">
      <aside className="bg-forest text-cream lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between p-5 lg:block">
          <Link href="/admin" className="block">
            <Wordmark tone="light" className="text-4xl" decorative />
            <span className="mt-1 block text-xs font-bold uppercase tracking-[0.25em] text-turmeric">Store admin</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-cream/80 hover:text-white lg:mt-4">
            View store <ExternalLink aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>
        <AdminNav items={items} />
        <div className="hidden p-5 text-xs text-cream/70 lg:absolute lg:bottom-0 lg:block">
          {user.email}
          <br />
          {ROLE_LABEL[user.role]}
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
      <Toaster position="top-center" richColors />
    </div>
  );
}
