"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function AnnouncementBar({ items = [] }: { items?: { text: string; href?: string }[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    if (items.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), 4500);
    return () => window.clearInterval(id);
  }, [items.length]);

  const current = items[index % Math.max(items.length, 1)];
  if (!current) return null;

  return (
    <div className="bg-forest text-cream" role="region" aria-label="Announcements">
      {/* Mobile: one message at a time */}
      <p className="px-4 py-2 text-center text-xs font-semibold tracking-wide md:hidden">
        {current.href ? (
          <Link href={current.href} className="underline underline-offset-4">
            {current.text}
          </Link>
        ) : (
          current.text
        )}
      </p>
      {/* Desktop: all messages */}
      <ul className="mx-auto hidden max-w-7xl items-center justify-center gap-x-8 px-6 py-2 text-xs font-semibold tracking-wide md:flex">
        {items.map((item, i) => (
          <li key={item.text} className="flex items-center gap-8">
            {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-turmeric" />}
            {item.href ? (
              <Link href={item.href} className="underline-offset-4 hover:underline">
                {item.text}
              </Link>
            ) : (
              <span>{item.text}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
