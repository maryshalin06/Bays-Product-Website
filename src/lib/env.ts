/** Central, typed access to server environment. Never import this from client components. */
export type PaymentMode = "razorpay" | "simulated" | "disabled";

/**
 * DEMO_STORE=true marks a showcase deployment: a sitewide "demo store" banner is shown and,
 * when no Razorpay keys are set, checkout uses simulated payments (nothing is charged).
 * Never set it on the real store.
 */
export const isDemoStore = () => process.env.DEMO_STORE === "true";

export function paymentMode(): PaymentMode {
  const explicit = process.env.PAYMENT_MODE;
  const hasKeys = !!process.env.RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET;
  const production = process.env.NODE_ENV === "production";
  if (explicit === "simulated") {
    if (production && !isDemoStore()) {
      console.error("PAYMENT_MODE=simulated is ignored in production unless DEMO_STORE=true.");
      return "disabled";
    }
    return "simulated";
  }
  if (hasKeys) return "razorpay";
  if (isDemoStore()) return "simulated";
  return "disabled";
}

export const flags = {
  kioskApiEnabled: () => process.env.KIOSK_API_ENABLED === "true",
  phoneOtpEnabled: () => process.env.PHONE_OTP_ENABLED === "true",
  googleEnabled: () => !!process.env.AUTH_GOOGLE_ID && !!process.env.AUTH_GOOGLE_SECRET,
};

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
