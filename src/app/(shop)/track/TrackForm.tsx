"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Notice, buttonStyles, inputStyles } from "@/components/shop/ui";

export function TrackForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ number: f.get("number"), email: f.get("email") }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok && data.token) router.push(`/order/${data.token}`);
    else setError(data.error ?? "We couldn't find that order.");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Order number" htmlFor="number" hint="Looks like BAY-261119-XXXXX">
        <input id="number" name="number" required autoCapitalize="characters" className={inputStyles} />
      </Field>
      <Field label="Email used at checkout" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" required className={inputStyles} />
      </Field>
      <button type="submit" disabled={busy} className={`${buttonStyles.primary} w-full`}>
        {busy ? "Looking up…" : "Find my order"}
      </button>
    </form>
  );
}
