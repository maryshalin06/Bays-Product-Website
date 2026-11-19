import { Wordmark } from "@/components/brand/Logo";

export function AuthShell({ title, intro, children, footer }: { title: string; intro?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-14">
      <div className="rounded-[var(--radius-card)] bg-white p-8 shadow-[var(--shadow-soft)]">
        <Wordmark className="text-4xl" decorative />
        <h1 className="mt-6 font-display text-3xl font-black text-forest">{title}</h1>
        {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
    </div>
  );
}
