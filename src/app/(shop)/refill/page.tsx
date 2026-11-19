import type { Metadata } from "next";
import Image from "next/image";
import { Droplets, MapPin, Recycle, Scale } from "lucide-react";
import { getKiosks } from "@/lib/catalog/repo";
import { formatPaise } from "@/lib/format";
import { Container, Eyebrow, Notice } from "@/components/shop/ui";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Oil refill stations", description: "Refill cooking oil in your own bottle at Bay's refill stations." };

const OIL_LABEL: Record<string, string> = { groundnut: "Groundnut", sunflower: "Sunflower", coconut: "Coconut", sesame: "Sesame" };
const STATUS: Record<string, [string, string]> = {
  ACTIVE: ["Open", "bg-forest text-cream"],
  OFFLINE: ["Temporarily offline", "bg-chilli/10 text-chilli"],
  PLANNED: ["Coming soon", "bg-cobalt/10 text-cobalt"],
  DEMO: ["Concept / demo", "bg-turmeric/30 text-forest"],
};

export default async function RefillPage() {
  const kiosks = await getKiosks();
  const steps = [
    { icon: Recycle, title: "Bring a clean bottle", text: "Any food-safe container with a lid." },
    { icon: Scale, title: "Choose oil and amount", text: "Pay only for the millilitres you need." },
    { icon: Droplets, title: "Fill and go", text: "Less plastic, same goodness." },
  ];
  return (
    <>
      <section className="bg-turmeric">
        <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-2">
          <div className="text-forest">
            <Eyebrow className="text-forest/70">Refill · Reuse · Reduce</Eyebrow>
            <h1 className="mt-2 font-display text-5xl font-black sm:text-6xl">Oil refill stations</h1>
            <p className="mt-4 max-w-lg text-lg text-forest/80">Fill your own bottle with fresh cooking oil — groundnut, sunflower, coconut and sesame.</p>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-lift)]">
            <Image src="/brand/reference/board-kiosk.png" alt="Bay's oil refill station" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </Container>
      </section>

      <Container className="py-14">
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-soft)]">
              <span className="text-sm font-black text-turmeric">0{i + 1}</span>
              <Icon aria-hidden className="mt-2 h-8 w-8 text-forest" />
              <h2 className="mt-3 font-display text-xl font-extrabold text-forest">{title}</h2>
              <p className="text-ink-soft">{text}</p>
            </li>
          ))}
        </ol>

        <h2 id="kiosks" className="mb-4 mt-16 scroll-mt-28 font-display text-3xl font-black text-forest">Find a station</h2>
        {kiosks.some((k) => k.status === "DEMO") && (
          <div className="mb-6"><Notice tone="warn">Stations are being set up. The listings below are concept entries — locations and prices will be confirmed before launch.</Notice></div>
        )}
        <ul className="grid gap-4 md:grid-cols-2">
          {kiosks.map((k) => {
            const [label, tone] = STATUS[k.status] ?? STATUS.DEMO;
            return (
              <li key={k.code} className="rounded-[var(--radius-card)] border border-forest/10 bg-white p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-forest">{k.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-ink-soft"><MapPin aria-hidden className="h-4 w-4" /> {k.addressLine}, {k.city}</p>
                    <p className="text-sm text-ink-soft">{k.hours}</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-bold", tone)}>{label}</span>
                </div>
                <table className="mt-4 w-full text-sm">
                  <caption className="sr-only">Oil prices at {k.name}</caption>
                  <thead><tr className="text-left text-ink-soft"><th className="py-1 font-semibold">Oil</th><th className="py-1 font-semibold">Per litre</th><th className="py-1 font-semibold">Status</th></tr></thead>
                  <tbody>
                    {k.oils.map((o) => (
                      <tr key={o.oilType} className="border-t border-forest/10">
                        <td className="py-2 font-bold text-forest">{OIL_LABEL[o.oilType] ?? o.oilType}</td>
                        <td className="py-2">{formatPaise(o.pricePerLitreInPaise)}</td>
                        <td className={cn("py-2", o.available ? "text-forest" : "text-ink-soft")}>{o.available ? "Available" : "Out of stock"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </li>
            );
          })}
        </ul>
      </Container>
    </>
  );
}
