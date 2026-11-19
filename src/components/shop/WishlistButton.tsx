"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { useShop } from "./CartProvider";

export function WishlistButton({
  slug,
  name,
  className,
  withLabel = false,
}: {
  slug: string;
  name: string;
  className?: string;
  withLabel?: boolean;
}) {
  const { isWishlisted, toggleWishlist, hydrated } = useShop();
  const saved = hydrated && isWishlisted(slug);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      onClick={() => toggleWishlist(slug)}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/90 text-forest shadow-sm transition hover:bg-white",
        withLabel ? "px-5 font-bold" : "w-11",
        className,
      )}
    >
      <Heart aria-hidden className={cn("h-5 w-5", saved && "fill-chilli text-chilli")} />
      {withLabel && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
