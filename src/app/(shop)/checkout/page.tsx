import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/guards";
import { paymentMode } from "@/lib/env";
import { Container } from "@/components/shop/ui";
import { CheckoutForm } from "./CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  return (
    <Container className="py-10">
      <CheckoutForm mode={paymentMode()} defaults={{ email: user?.email ?? "", name: user?.name ?? "", phone: user?.phone ?? "" }} />
    </Container>
  );
}
