"use client";

import { useState } from "react";

type State = { kind: "idle" } | { kind: "loading" } | { kind: "ok"; message: string } | { kind: "error"; message: string };

export function NewsletterForm() {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get("email") ?? "");
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { error?: string; status?: string };
      if (!res.ok) {
        setState({ kind: "error", message: data.error ?? "Something went wrong. Please try again." });
        return;
      }
      form.reset();
      setState({
        kind: "ok",
        message: data.status === "exists" ? "You are already on the list." : "Thank you for subscribing.",
      });
    } catch {
      setState({ kind: "error", message: "Network error. Please try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full max-w-md">
      <label htmlFor="newsletter-email" className="mb-2 block text-sm font-bold">
        Newsletter
      </label>
      <div className="flex gap-2">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          aria-describedby="newsletter-status"
          className="h-12 min-w-0 flex-1 rounded-full border border-cream/30 bg-forest-700 px-5 text-cream placeholder:text-cream/55 focus:border-turmeric"
        />
        <button
          type="submit"
          disabled={state.kind === "loading"}
          className="h-12 rounded-full bg-turmeric px-6 font-bold text-forest transition hover:brightness-95 disabled:opacity-60"
        >
          {state.kind === "loading" ? "Joining…" : "Subscribe"}
        </button>
      </div>
      <p
        id="newsletter-status"
        role={state.kind === "error" ? "alert" : "status"}
        className={`mt-2 min-h-5 text-sm ${state.kind === "error" ? "text-[#ffb4a8]" : "text-turmeric"}`}
      >
        {state.kind === "ok" || state.kind === "error" ? state.message : ""}
      </p>
    </form>
  );
}
