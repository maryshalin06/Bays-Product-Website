"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

type Result = { serviceable: boolean; coldChain: boolean; city?: string; deliveryDays?: number; reason?: string };

export function PincodeCheck({ needsColdChain = false }: { needsColdChain?: boolean }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/pincode?code=${encodeURIComponent(pin)}`);
      setResult(await res.json());
    } catch {
      setResult({ serviceable: false, coldChain: false, reason: "Couldn't check right now. Try again." });
    } finally {
      setBusy(false);
    }
  }

  let message: string | null = null;
  let ok = false;
  if (result) {
    if (!result.serviceable) message = result.reason ?? "We don't deliver here yet.";
    else if (needsColdChain && !result.coldChain) message = `We deliver to ${result.city}, but not this chilled item yet.`;
    else {
      ok = true;
      message = `Delivers to ${result.city} in about ${result.deliveryDays} day${result.deliveryDays === 1 ? "" : "s"}.`;
    }
  }

  return (
    <form onSubmit={check} className="rounded-2xl border border-forest/15 bg-white/70 p-4">
      <label htmlFor="pdp-pin" className="flex items-center gap-2 text-sm font-bold text-forest">
        <MapPin aria-hidden className="h-4 w-4" /> Check delivery
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="pdp-pin"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          pattern="[1-9][0-9]{5}"
          placeholder="6-digit PIN code"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          className="h-11 w-full rounded-full border border-forest/25 bg-white px-4 text-base outline-none focus:border-forest"
        />
        <button type="submit" disabled={pin.length !== 6 || busy} className="h-11 rounded-full bg-forest px-5 text-sm font-bold text-cream disabled:opacity-40">
          {busy ? "Checking…" : "Check"}
        </button>
      </div>
      {message && (
        <p role="status" className={`mt-2 text-sm font-semibold ${ok ? "text-forest" : "text-chilli"}`}>
          {message}
        </p>
      )}
    </form>
  );
}
