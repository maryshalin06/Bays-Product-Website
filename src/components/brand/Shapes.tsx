import { cn } from "@/lib/cn";

/**
 * Decorative geometric colour blocks drawn from the kit's "Graphic elements"
 * board: quarter-rounded rectangles, circles, leaf forms and arches.
 * All are aria-hidden: they carry no information.
 */

export function ShapeCluster({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      focusable="false"
      className={cn("h-auto w-full", className)}
    >
      <path d="M0 20Q0 0 20 0h70q30 0 30 30v40H0V20Z" fill="#FFBB2D" />
      <path d="M130 0h60q20 0 20 30v70q0 30-30 30h-50V0Z" fill="#CC2828" />
      <circle cx="46" cy="124" r="40" fill="#2563EB" />
      <path d="M0 240C30 160 90 130 150 130h90v110H0Z" fill="#0F3D2E" />
      <path d="M150 240c0-40 30-60 90-60v60h-90Z" fill="#D97B56" opacity="0.95" />
    </svg>
  );
}

export function LeafBlock({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      focusable="false"
      className={cn("h-auto w-full", className)}
    >
      <rect width="240" height="240" fill="#F8F4E9" />
      <path d="M0 150C0 60 80 6 160 0v100C120 130 60 120 0 150Z" fill="#0F3D2E" />
      <rect x="170" width="70" height="240" fill="#E8805B" />
      <path d="M30 240c20-60 70-76 140-50l-30 50H30Z" fill="#D97B56" />
    </svg>
  );
}

export function Arch({ className, color = "#FFBB2D" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 120 60" aria-hidden="true" focusable="false" className={cn("h-auto w-full", className)}>
      <path d="M0 60a60 60 0 0 1 120 0H0Z" fill={color} />
    </svg>
  );
}
