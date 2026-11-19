/**
 * Transactional email. Uses the Resend REST API when RESEND_API_KEY is set.
 * In development without a key, messages are logged to the server console.
 * In production without a key, sending fails loudly (callers decide how to surface it).
 * NOTE: the Resend integration is written against its public REST contract but has
 * not been exercised against a live account in this repository's test suite.
 */
export interface MailMessage { to: string; subject: string; text: string; html?: string }

export async function sendMail(msg: MailMessage): Promise<{ delivered: boolean; mode: "resend" | "console" }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM ?? "Bay's <no-reply@example.com>";
  if (!key) {
    if (process.env.NODE_ENV === "production") throw new Error("Email provider not configured (RESEND_API_KEY).");
    console.info(`[mail:console] to=${msg.to} subject="${msg.subject}"\n${msg.text}\n`);
    return { delivered: false, mode: "console" };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html }),
  });
  if (!res.ok) throw new Error(`Email provider error ${res.status}`);
  return { delivered: true, mode: "resend" };
}

/** SMS for phone OTP. Only a console provider exists; production needs a real DLT-registered provider. */
export async function sendSms(phone: string, text: string): Promise<void> {
  if (process.env.SMS_PROVIDER === "console" && process.env.NODE_ENV !== "production") {
    console.info(`[sms:console] +91${phone}: ${text}`);
    return;
  }
  throw new Error("No SMS provider configured. Phone OTP stays disabled until one is integrated.");
}
