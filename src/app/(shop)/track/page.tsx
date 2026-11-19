import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageTitle } from "@/components/shop/ui";
import { TrackForm } from "./TrackForm";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <Container className="max-w-lg">
      <PageTitle eyebrow="Orders" title="Track your order" intro="Enter your order number and the email you used at checkout." />
      <TrackForm />
      <p className="mt-6 text-sm text-ink-soft">
        Have an account? <Link href="/account" className="font-bold text-forest underline">See all your orders</Link>.
      </p>
    </Container>
  );
}
