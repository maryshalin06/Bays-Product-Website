import { cn } from "@/lib/cn";

/**
 * PROVISIONAL LOGO ARTWORK
 * The branding kit only supplies raster reference images, so these components
 * rebuild the Bay's wordmark from a heavy rounded display face plus a drawn
 * leaf apostrophe. They are a faithful stand-in, not the approved master:
 * replace with the official vector files (see docs/BRAND-ASSETS.md).
 */

type Tone = "dark" | "light";

const toneClass: Record<Tone, string> = {
  dark: "text-forest",
  light: "text-cream",
};

/** The signature yellow leaf that replaces the apostrophe. */
export function LeafApostrophe({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 34"
      aria-hidden="true"
      focusable="false"
      className={cn("inline-block fill-turmeric", className)}
    >
      <path d="M15 0.5C22.5 4 25 12.5 20.5 20.5C17.5 26 11.5 29.8 4.5 33C8.6 26.6 6.8 21.4 6.8 15.2C6.8 8.6 10 3.2 15 0.5Z" />
    </svg>
  );
}

interface LogoProps {
  tone?: Tone;
  className?: string;
  /** Accessible name is always "Bay's"; set false when the logo is purely decorative. */
  decorative?: boolean;
}

/** Primary wordmark: Bay's with leaf apostrophe. Size it with a text-* class. */
export function Wordmark({ tone = "dark", className, decorative }: LogoProps) {
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "Bay's"}
      aria-hidden={decorative ? true : undefined}
      className={cn(
        "relative inline-flex items-baseline font-display font-black leading-none tracking-[-0.045em] select-none",
        toneClass[tone],
        className,
      )}
    >
      <span aria-hidden="true">Bay</span>
      <LeafApostrophe className="mx-[0.01em] h-[0.5em] w-[0.36em] -translate-y-[0.4em] -rotate-[8deg]" />
      <span aria-hidden="true" className="-ml-[0.04em]">
        s
      </span>
    </span>
  );
}

const TAGLINE = "Goodness for everyday life";

export function Tagline({ tone = "dark", className }: LogoProps) {
  return (
    <span
      className={cn(
        "block font-sans text-[0.6rem] font-bold uppercase tracking-[0.34em] sm:text-[0.66rem]",
        toneClass[tone],
        className,
      )}
    >
      {TAGLINE}
    </span>
  );
}

/** Vertical lockup: wordmark above tagline. */
export function VerticalLockup({ tone = "dark", className }: LogoProps) {
  return (
    <span className={cn("inline-flex flex-col items-center gap-2 text-center", className)}>
      <Wordmark tone={tone} className="text-6xl" />
      <Tagline tone={tone} />
    </span>
  );
}

/** Horizontal lockup: wordmark | tagline. */
export function HorizontalLockup({ tone = "dark", className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-4", className)}>
      <Wordmark tone={tone} className="text-5xl" />
      <span
        aria-hidden="true"
        className={cn("h-9 w-px", tone === "dark" ? "bg-forest/30" : "bg-cream/40")}
      />
      <Tagline tone={tone} className="max-w-[9rem] leading-relaxed" />
    </span>
  );
}

/**
 * B monogram with leaf, drawn as paths so it needs no font (used for
 * favicon, app icon and social avatar).
 */
export function Monogram({
  tone = "dark",
  className,
  rounded = true,
}: LogoProps & { rounded?: boolean }) {
  const bg = tone === "dark" ? "#0F3D2E" : "#F8F4E9";
  const fg = tone === "dark" ? "#F8F4E9" : "#0F3D2E";
  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label="Bay's monogram"
      className={cn("h-12 w-12", className)}
    >
      <rect width="120" height="120" rx={rounded ? 28 : 0} fill={bg} />
      <path
        fill={fg}
        fillRule="evenodd"
        d="M34 28h28c13 0 21 6.4 21 16.5 0 6.6-3.6 11.2-9.6 13.2 8.2 1.6 13.6 7.4 13.6 15.8C87 85 77.6 92 63 92H34V28Zm17 12.5V53h8.4c5.4 0 8.4-2.4 8.4-6.4s-3-6.1-8.4-6.1H51Zm0 24.5v13h10c6 0 9.2-2.5 9.2-6.6S67 65 61 65H51Z"
      />
      <path
        fill="#FFBB2D"
        d="M87 18c6.6 3 8.8 10.6 4.8 17.6-2.6 4.8-7.8 8.2-14 11 3.6-5.6 2-10.2 2-15.6 0-5.8 2.8-10.6 7.2-13Z"
      />
    </svg>
  );
}

/** Circular brand mark: monogram with the tagline set on a ring. */
export function BrandMark({ tone = "dark", className }: LogoProps) {
  const ink = tone === "dark" ? "#0F3D2E" : "#F8F4E9";
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label="Bay's brand mark: goodness for everyday life"
      className={cn("h-32 w-32", className)}
    >
      <defs>
        <path id="bays-ring" d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0" />
      </defs>
      <circle cx="100" cy="100" r="92" fill="none" stroke={ink} strokeOpacity="0.2" />
      <text
        fill={ink}
        fontSize="13"
        fontWeight="700"
        letterSpacing="5.2"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <textPath href="#bays-ring" startOffset="2%">
          GOODNESS FOR EVERYDAY LIFE ·
        </textPath>
      </text>
      <g transform="translate(60 60) scale(0.67)">
        <path
          fill={ink}
          fillRule="evenodd"
          d="M34 28h28c13 0 21 6.4 21 16.5 0 6.6-3.6 11.2-9.6 13.2 8.2 1.6 13.6 7.4 13.6 15.8C87 85 77.6 92 63 92H34V28Zm17 12.5V53h8.4c5.4 0 8.4-2.4 8.4-6.4s-3-6.1-8.4-6.1H51Zm0 24.5v13h10c6 0 9.2-2.5 9.2-6.6S67 65 61 65H51Z"
        />
        <path
          fill="#FFBB2D"
          d="M87 18c6.6 3 8.8 10.6 4.8 17.6-2.6 4.8-7.8 8.2-14 11 3.6-5.6 2-10.2 2-15.6 0-5.8 2.8-10.6 7.2-13Z"
        />
      </g>
    </svg>
  );
}
