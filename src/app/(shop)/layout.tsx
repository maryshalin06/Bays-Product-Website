import { AnnouncementBar } from "@/components/shop/AnnouncementBar";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { ShopProvider } from "@/components/shop/CartProvider";
import { Footer } from "@/components/shop/Footer";
import { Header } from "@/components/shop/Header";
import { Toaster } from "sonner";
import { getSettings } from "@/lib/settings";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <ShopProvider>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <AnnouncementBar items={settings.announcement.items} />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <CartDrawer freeThresholdMinor={settings.shipping.freeThresholdMinor} />
      <Toaster position="bottom-center" richColors />
    </ShopProvider>
  );
}
