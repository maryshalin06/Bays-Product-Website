import { cn } from "@/lib/cn";

export function AdminHeader({ title, intro, actions }: { title: string; intro?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-black text-forest">{title}</h1>
        {intro && <p className="mt-1 text-ink-soft">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, className, children, actions }: { title?: string; className?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-forest/10 bg-white p-5 shadow-sm", className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-lg font-extrabold text-forest">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export const th = "px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-ink-soft";
export const td = "px-4 py-3 align-top";
export const adminInput =
  "h-10 w-full rounded-lg border border-forest/20 bg-white px-3 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/15";
export const adminLabel = "mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft";
export const btn = {
  primary: "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-forest px-4 text-sm font-bold text-cream hover:bg-forest-700 disabled:opacity-50",
  secondary: "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-forest/25 bg-white px-4 text-sm font-bold text-forest hover:border-forest disabled:opacity-50",
  danger: "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-chilli/40 bg-white px-4 text-sm font-bold text-chilli hover:bg-chilli/5 disabled:opacity-50",
};

export function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold", className)}>{children}</span>;
}
