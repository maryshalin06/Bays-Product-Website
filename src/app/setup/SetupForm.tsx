"use client";

import { useActionState } from "react";
import { Field, Notice, buttonStyles, inputStyles } from "@/components/shop/ui";
import { runSetup } from "./actions";

export function SetupForm() {
  const [state, action, pending] = useActionState(runSetup, undefined);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Setup code" htmlFor="token" hint="The SETUP_TOKEN value you added in Vercel.">
        <input id="token" name="token" type="password" required autoComplete="off" className={inputStyles} />
      </Field>
      <Field label="Your name" htmlFor="name">
        <input id="name" name="name" required autoComplete="name" defaultValue={state?.name} className={inputStyles} />
      </Field>
      <Field label="Admin email" htmlFor="email" hint="You'll sign in to the admin with this.">
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} className={inputStyles} />
      </Field>
      <Field label="Admin password" htmlFor="password" hint="At least 8 characters, with a letter and a number.">
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputStyles} />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="demo" defaultChecked className="mt-0.5 h-5 w-5 accent-forest" />
        <span>Load the 5 categories, demo products, refill stations and sample delivery PIN codes (recommended; you can replace them later)</span>
      </label>
      <button type="submit" disabled={pending} className={`${buttonStyles.primary} w-full`}>
        {pending ? "Setting up…" : "Create admin and set up store"}
      </button>
    </form>
  );
}
