"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { siteConfig } from "@/lib/site-config";
import { useShop } from "./CartProvider";
import { cn } from "@/lib/cn";

export function Header() {
  const { itemCount, openCart, wishlist, hydrated } = useShop();
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // Close the slide-out menu whenever navigation happens.
  useEffect(() => {
    menuRef.current?.close();
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q");
    const term = typeof q === "string" ? q.trim() : "";
    router.push(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop");
    setSearchOpen(false);
  }

  const iconBtn =
    "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-forest transition hover:bg-forest/10";

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:h-20">
        <button
          type="button"
          className={cn(iconBtn, "lg:hidden")}
          aria-label="Open menu"
          onClick={() => menuRef.current?.showModal()}
        >
          <Menu aria-hidden className="h-6 w-6" />
        </button>

        <Link href="/" aria-label="Bay's home" className="mr-2 flex items-center lg:mr-8">
          <Wordmark className="text-4xl lg:text-5xl" decorative />
          <span className="sr-only">Bay&apos;s — Goodness for everyday life</span>
        </Link>

        <nav aria-label="Primary" className="hidden flex-1 items-center gap-1 lg:flex">
          {siteConfig.nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-[0.95rem] font-bold text-forest transition hover:bg-forest/10",
                  active && "bg-forest text-cream hover:bg-forest",
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/refill"
            className="rounded-full px-4 py-2 text-[0.95rem] font-bold text-forest transition hover:bg-forest/10"
          >
            Refill
          </Link>
        </nav>

        <div className="ml-auto flex items-center">
          <button
            type="button"
            className={iconBtn}
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((o) => !o)}
          >
            {searchOpen ? <X aria-hidden className="h-5 w-5" /> : <Search aria-hidden className="h-5 w-5" />}
          </button>
          <Link href="/account" className={cn(iconBtn, "hidden sm:inline-flex")} aria-label="Account">
            <User aria-hidden className="h-5 w-5" />
          </Link>
          <Link href="/wishlist" className={iconBtn} aria-label={`Wishlist${hydrated && wishlist.length ? `, ${wishlist.length} saved` : ""}`}>
            <Heart aria-hidden className="h-5 w-5" />
            {hydrated && wishlist.length > 0 && (
              <span aria-hidden className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-chilli" />
            )}
          </Link>
          <button
            type="button"
            className={iconBtn}
            onClick={openCart}
            aria-label={`Open cart${hydrated && itemCount ? `, ${itemCount} items` : ""}`}
          >
            <ShoppingBag aria-hidden className="h-5 w-5" />
            {hydrated && itemCount > 0 && (
              <span
                aria-hidden
                className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-turmeric px-1 text-[0.7rem] font-black text-forest"
              >
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <form
          role="search"
          onSubmit={onSearch}
          className="border-t border-forest/10 bg-cream px-4 py-3 sm:px-6"
        >
          <div className="mx-auto flex max-w-2xl gap-2">
            <label htmlFor="site-search" className="sr-only">
              Search products
            </label>
            <input
              ref={searchRef}
              id="site-search"
              name="q"
              type="search"
              autoComplete="off"
              placeholder="Search masala, milk, oils, jewels, silks"
              className="h-12 w-full rounded-full border border-forest/25 bg-white px-5 text-base outline-none placeholder:text-ink-soft/70 focus:border-forest"
            />
            <button
              type="submit"
              className="h-12 rounded-full bg-forest px-6 font-bold text-cream transition hover:bg-forest-700"
            >
              Search
            </button>
          </div>
        </form>
      )}

      {/* Mobile slide-out menu (native dialog: focus trap + Esc included) */}
      <dialog
        ref={menuRef}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-[min(22rem,88vw)] bg-cream p-0 text-ink backdrop:bg-forest-900/50 open:animate-[rise-in_0.25s_ease-out]"
        onClick={(e) => {
          if (e.target === menuRef.current) menuRef.current?.close();
        }}
      >
        <div className="flex items-center justify-between border-b border-forest/10 p-4">
          <Wordmark className="text-4xl" decorative />
          <button
            type="button"
            className={iconBtn}
            aria-label="Close menu"
            onClick={() => menuRef.current?.close()}
          >
            <X aria-hidden className="h-6 w-6" />
          </button>
        </div>
        <nav aria-label="Mobile" className="flex flex-col p-4">
          {[...siteConfig.nav, { label: "Oil Refill", href: "/refill" }, { label: "Shop all", href: "/shop" }].map(
            (item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-2xl px-4 py-3.5 font-display text-2xl font-extrabold text-forest transition hover:bg-forest/10"
              >
                {item.label}
              </Link>
            ),
          )}
          <hr className="my-3 border-forest/10" />
          <Link href="/account" className="rounded-2xl px-4 py-3 font-bold text-forest hover:bg-forest/10">
            Account
          </Link>
          <Link href="/wishlist" className="rounded-2xl px-4 py-3 font-bold text-forest hover:bg-forest/10">
            Wishlist
          </Link>
        </nav>
      </dialog>
    </header>
  );
}
