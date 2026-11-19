"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import type { Paise, Product, Variant } from "@/lib/catalog/types";

/**
 * Client-side cart and wishlist.
 *
 * IMPORTANT: this is a display/persistence layer only (localStorage). Prices
 * held here are for rendering. Once the backend is wired, checkout MUST
 * re-price every line from the database and enforce stock server-side; the
 * client's numbers are never trusted.
 */

export interface CartLine {
  variantId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  imageUrl: string;
  imageAlt: string;
  unitPriceInPaise: Paise;
  quantity: number;
  maxQuantity: number;
}

type Action =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "add"; line: CartLine }
  | { type: "set"; variantId: string; quantity: number }
  | { type: "remove"; variantId: string }
  | { type: "clear" };

const CART_KEY = "bays.cart.v1";
const WISHLIST_KEY = "bays.wishlist.v1";
export const MAX_PER_LINE = 10;

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return action.lines;
    case "add": {
      const existing = state.find((l) => l.variantId === action.line.variantId);
      if (!existing) {
        return [...state, { ...action.line, quantity: Math.min(action.line.quantity, action.line.maxQuantity) }];
      }
      return state.map((l) =>
        l.variantId === existing.variantId
          ? { ...l, quantity: Math.min(l.quantity + action.line.quantity, l.maxQuantity) }
          : l,
      );
    }
    case "set":
      return state
        .map((l) =>
          l.variantId === action.variantId
            ? { ...l, quantity: Math.max(0, Math.min(action.quantity, l.maxQuantity)) }
            : l,
        )
        .filter((l) => l.quantity > 0);
    case "remove":
      return state.filter((l) => l.variantId !== action.variantId);
    case "clear":
      return [];
  }
}

interface ShopContextValue {
  lines: CartLine[];
  itemCount: number;
  subtotalInPaise: Paise;
  hydrated: boolean;
  addToCart: (product: Product, variant: Variant, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeLine: (variantId: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  wishlist: string[];
  isWishlisted: (slug: string) => boolean;
  toggleWishlist: (slug: string) => void;
  /** Polite live-region message for assistive tech. */
  announcement: string;
}

const ShopContext = createContext<ShopContextValue | null>(null);

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / quota): cart still works in-memory */
  }
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.variantId === "string" &&
    typeof v.productSlug === "string" &&
    typeof v.unitPriceInPaise === "number" &&
    typeof v.quantity === "number" &&
    typeof v.maxQuantity === "number"
  );
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  // Hydrate from localStorage after mount (it doesn't exist during server render).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const stored = safeRead<unknown[]>(CART_KEY, []);
    dispatch({ type: "hydrate", lines: Array.isArray(stored) ? stored.filter(isCartLine) : [] });
    const wl = safeRead<unknown[]>(WISHLIST_KEY, []);
    setWishlist(Array.isArray(wl) ? wl.filter((x): x is string => typeof x === "string") : []);
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (hydrated) safeWrite(CART_KEY, lines);
  }, [lines, hydrated]);

  useEffect(() => {
    if (hydrated) safeWrite(WISHLIST_KEY, wishlist);
  }, [wishlist, hydrated]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) {
        const stored = safeRead<unknown[]>(CART_KEY, []);
        dispatch({ type: "hydrate", lines: Array.isArray(stored) ? stored.filter(isCartLine) : [] });
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addToCart = useCallback((product: Product, variant: Variant, quantity = 1) => {
    const maxQuantity = Math.max(0, Math.min(variant.stock, MAX_PER_LINE));
    if (maxQuantity === 0) {
      setAnnouncement(`${product.name} ${variant.name} is out of stock`);
      return;
    }
    const image = product.images[0];
    dispatch({
      type: "add",
      line: {
        variantId: variant.id,
        productSlug: product.slug,
        productName: product.name,
        variantName: variant.name,
        imageUrl: image?.url ?? "",
        imageAlt: image?.alt ?? product.name,
        unitPriceInPaise: variant.priceInPaise,
        quantity,
        maxQuantity,
      },
    });
    setAnnouncement(`${product.name} ${variant.name} added to cart`);
    setCartOpen(true);
  }, []);

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    dispatch({ type: "set", variantId, quantity });
  }, []);
  const removeLine = useCallback((variantId: string) => {
    dispatch({ type: "remove", variantId });
    setAnnouncement("Item removed from cart");
  }, []);
  const clearCart = useCallback(() => dispatch({ type: "clear" }), []);

  const toggleWishlist = useCallback((slug: string) => {
    setWishlist((current) => {
      const has = current.includes(slug);
      setAnnouncement(has ? "Removed from wishlist" : "Saved to wishlist");
      return has ? current.filter((s) => s !== slug) : [...current, slug];
    });
  }, []);

  const value = useMemo<ShopContextValue>(
    () => ({
      lines,
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
      subtotalInPaise: lines.reduce((sum, l) => sum + l.unitPriceInPaise * l.quantity, 0),
      hydrated,
      addToCart,
      setQuantity,
      removeLine,
      clearCart,
      cartOpen,
      openCart: () => setCartOpen(true),
      closeCart: () => setCartOpen(false),
      wishlist,
      isWishlisted: (slug: string) => wishlist.includes(slug),
      toggleWishlist,
      announcement,
    }),
    [lines, hydrated, addToCart, setQuantity, removeLine, clearCart, cartOpen, wishlist, toggleWishlist, announcement],
  );

  return (
    <ShopContext.Provider value={value}>
      {children}
      <div aria-live="polite" role="status" className="sr-only">
        {announcement}
      </div>
    </ShopContext.Provider>
  );
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside <ShopProvider>");
  return ctx;
}
