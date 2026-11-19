/** Central, typed access to server environment. Never import this from client components. */
export type PaymentMode = "razorpay" | "simulated" | "disabled";

export function paymentMode(): PaymentMode {
  const explicit = process.env.PAYMENT_MODE;
  const hasKeys = !!process.env.RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET;
  if (explicit === "simulated") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("PAYMENT_MODE=simulated is forbidden in production.");
    }
    return "simulated";
  }
  if (explicit === "razorpay" || hasKeys) return hasKeys ? "razorpay" : "disabled";
  return "disabled";
}

export const flags = {
  kioskApiEnabled: () => process.env.KIOSK_API_ENABLED === "true",
  phoneOtpEnabled: () => process.env.PHONE_OTP_ENABLED === "true",
  googleEnabled: () => !!process.env.AUTH_GOOGLE_ID && !!process.env.AUTH_GOOGLE_SECRET,
};

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
