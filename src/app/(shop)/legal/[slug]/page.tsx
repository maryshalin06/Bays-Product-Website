import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSettings, type BusinessInfo, type ShippingSettings } from "@/lib/settings";
import { formatPaise } from "@/lib/format";
import { Container, Notice, PageTitle } from "@/components/shop/ui";

export const dynamic = "force-dynamic";

/**
 * Starter policy text. These are TEMPLATES, not legal advice: the business owner must
 * have them reviewed (Consumer Protection (E-Commerce) Rules 2020, DPDP Act 2023, FSSAI)
 * and fill in the business details from Admin → Settings before launch.
 */
type Section = { h: string; p: string[] };
const PAGES: Record<string, { title: string; sections: (b: BusinessInfo, s: ShippingSettings) => Section[] }> = {
  "shipping-returns": {
    title: "Shipping & returns",
    sections: (_b, s) => [
      { h: "Where we deliver", p: ["We deliver to the PIN codes listed as serviceable at checkout. Chilled items such as milk are delivered only where cold-chain delivery is available."] },
      { h: "Delivery charges", p: [`Delivery is free on orders of ${formatPaise(s.freeThresholdMinor)} or more. Below that, a flat delivery charge of ${formatPaise(s.flatMinor)} applies. The exact amount is always shown before you pay.`] },
      { h: "Delivery times", p: ["The estimated delivery time for your PIN code is shown at checkout. Jewellery is sent by insured delivery and needs a signature on receipt."] },
      { h: "Cancellations", p: ["You can ask us to cancel an order before it is shipped. If you have already paid, the full amount is refunded to the original payment method."] },
      { h: "Returns", p: ["Perishable food items (masala, milk, oils) cannot be returned unless they arrive damaged, spoiled or incorrect — tell us within 48 hours of delivery with a photo.", "Unused jewellery and silks in their original packaging can be returned within 7 days of delivery. Customised or altered items cannot be returned."] },
      { h: "Refunds", p: ["Approved refunds are sent to the original payment method, usually within 5–7 working days after we receive and check the return."] },
    ],
  },
  terms: {
    title: "Terms & conditions",
    sections: (b) => [
      { h: "About us", p: [`This store is operated by ${b.legalName || "[legal business name]"}${b.address ? `, ${b.address}` : ""}${b.gstin ? ` (GSTIN ${b.gstin})` : ""}.`] },
      { h: "Products and prices", p: ["Prices are in Indian Rupees and include GST. We try to describe products accurately; colours of textiles and jewellery may vary slightly from photos.", "If a product is listed at an obviously wrong price, we may cancel the order and refund you in full."] },
      { h: "Orders", p: ["Your order is confirmed once payment is received. We may cancel an order if an item is out of stock or cannot be delivered to your address, with a full refund."] },
      { h: "Payments", p: ["Payments are processed securely by Razorpay. We never see or store your full card details."] },
      { h: "Accounts", p: ["Keep your password private. You are responsible for activity on your account."] },
      { h: "Governing law", p: ["These terms are governed by the laws of India."] },
    ],
  },
  privacy: {
    title: "Privacy policy",
    sections: (b) => [
      { h: "What we collect", p: ["Your name, email, phone number and delivery address when you order or create an account; the items you order; and basic technical data needed to run the site securely."] },
      { h: "How we use it", p: ["To process and deliver your orders, send order updates, provide customer support, prevent fraud, and — only if you subscribe — send our newsletter."] },
      { h: "Who we share it with", p: ["Only the service providers needed to run the store: our payment processor (Razorpay), delivery partners, email provider and hosting. We do not sell your personal data."] },
      { h: "Your rights", p: ["You can ask to see, correct or delete your personal data, and unsubscribe from marketing at any time."] },
      { h: "Contact", p: [`Write to ${b.email || "[contact email]"}${b.grievanceOfficer ? ` or our grievance officer: ${b.grievanceOfficer}` : ""}.`] },
    ],
  },
};

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = PAGES[(await params).slug];
  return { title: page?.title ?? "Not found" };
}

export default async function LegalPage({ params }: Props) {
  const page = PAGES[(await params).slug];
  if (!page) notFound();
  const { business, shipping } = await getSettings();
  return (
    <Container className="max-w-3xl">
      <PageTitle eyebrow="Policies" title={page.title} />
      {!business.legalName && (
        <div className="mb-8"><Notice tone="warn">Draft policy — business details are still being added.</Notice></div>
      )}
      <div className="space-y-8">
        {page.sections(business, shipping).map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-2xl font-extrabold text-forest">{s.h}</h2>
            {s.p.map((t, i) => <p key={i} className="mt-2 leading-relaxed text-ink">{t}</p>)}
          </section>
        ))}
      </div>
    </Container>
  );
}
