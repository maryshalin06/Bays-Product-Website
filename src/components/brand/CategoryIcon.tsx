import { cn } from "@/lib/cn";

/** Simple, flat category icons in the spirit of the kit's icon row. */
export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  const common = {
    viewBox: "0 0 64 64",
    "aria-hidden": true,
    focusable: false,
    className: cn("h-10 w-10", className),
  } as const;

  switch (slug) {
    case "masala":
      return (
        <svg {...common}>
          <path d="M6 34c6-9 16-13 26-13s20 4 26 13H6Z" fill="#FF7A6B" />
          <path d="M6 34h52c0 11-11.6 20-26 20S6 45 6 34Z" fill="#CC2828" />
        </svg>
      );
    case "milk":
      return (
        <svg {...common}>
          <rect x="24" y="4" width="16" height="7" rx="2.5" fill="#2563EB" />
          <path d="M22 13h20l4 12v28a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V25l4-12Z" fill="#2563EB" />
          <path d="M18 32h28" stroke="#F8F4E9" strokeWidth="2" opacity=".55" />
        </svg>
      );
    case "oils":
      return (
        <svg {...common}>
          <path d="M32 4C44 20 52 30 52 41a20 20 0 0 1-40 0C12 30 20 20 32 4Z" fill="#FFBB2D" />
        </svg>
      );
    case "jewels":
      return (
        <svg {...common}>
          <path d="M32 8 20 22l12 34 12-34L32 8Z" fill="#FF6B6B" />
          <path d="M10 24l22 32L20 22l-10 2Zm44 0L32 56l12-34 10 2Z" fill="#F0525B" />
          <path d="M32 8 20 22h24L32 8Z" fill="#FF8E8E" />
        </svg>
      );
    case "silks":
      return (
        <svg {...common}>
          <path
            d="M10 20C18 8 40 6 54 12c0 14-6 26-22 32S12 56 8 56c-4-8-6-24 2-36Z"
            fill="#0F3D2E"
          />
          <path d="M14 30c10-2 20-8 30-18M12 42c14-2 28-10 38-22" stroke="#F8F4E9" strokeWidth="2.4" fill="none" opacity=".7" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="20" fill="#0F3D2E" />
        </svg>
      );
  }
}
