import Link from "next/link";
import { cn } from "@/lib/cn";

/** Small shared building blocks for storefront pages. */

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6", className)}>{children}</div>;
}

export function Eyebrow({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <p className={cn("text-xs font-bold uppercase tracking-[0.22em] text-ink-soft", className)}>{children}</p>
  );
}

export function PageTitle({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: React.ReactNode }) {
  return (
    <div className="max-w-3xl py-10 sm:py-14">
      {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
      <h1 className="font-display text-4xl font-black text-forest sm:text-5xl">{title}</h1>
      {intro && <div className="mt-4 text-lg text-ink-soft">{intro}</div>}
    </div>
  );
}

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold transition disabled:cursor-not-allowed disabled:opacity-50";
export const buttonStyles = {
  primary: cn(buttonBase, "bg-forest text-cream hover:bg-forest-700"),
  accent: cn(buttonBase, "bg-turmeric text-forest hover:brightness-95"),
  outline: cn(buttonBase, "border-2 border-forest/25 text-forest hover:border-forest"),
  light: cn(buttonBase, "bg-cream text-forest hover:bg-white"),
};

export function ButtonLink({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: keyof typeof buttonStyles;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={cn(buttonStyles[variant], className)}>
      {children}
    </Link>
  );
}

export const inputStyles =
  "h-12 w-full rounded-xl border border-forest/25 bg-white px-4 text-base text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-forest focus:ring-2 focus:ring-forest/15 aria-[invalid=true]:border-chilli";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-forest">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1 text-sm font-semibold text-chilli">
          {error}
        </p>
      )}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "success"; children: React.ReactNode }) {
  const styles = {
    info: "border-cobalt/30 bg-cobalt/5 text-forest",
    warn: "border-turmeric bg-turmeric/15 text-forest",
    error: "border-chilli/40 bg-chilli/5 text-chilli",
    success: "border-forest/30 bg-forest-100 text-forest",
  }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-2xl border px-4 py-3 text-sm", styles)}>{children}</div>;
}
