import { db } from "@/lib/db";
import { PINCODE_RE } from "@/lib/validators";

export interface Serviceability {
  serviceable: boolean;
  coldChain: boolean;
  city?: string;
  state?: string;
  deliveryDays?: number;
  reason?: string;
}

/** Looks up delivery coverage for a PIN code from the admin-managed ServiceArea table. */
export async function checkPincode(pincode: string): Promise<Serviceability> {
  if (!PINCODE_RE.test(pincode)) return { serviceable: false, coldChain: false, reason: "Enter a valid 6-digit PIN code." };
  const area = await db.serviceArea.findUnique({ where: { pincode } });
  if (!area || !area.isActive) {
    return { serviceable: false, coldChain: false, reason: "We don't deliver to this PIN code yet." };
  }
  return { serviceable: true, coldChain: area.coldChain, city: area.city, state: area.state, deliveryDays: area.deliveryDays };
}

/** Per-product restriction check (e.g. { allowedPincodePrefixes: ["560"] }). */
export function violatesProductRestriction(restrictions: unknown, pincode: string): boolean {
  if (!restrictions || typeof restrictions !== "object") return false;
  const prefixes = (restrictions as { allowedPincodePrefixes?: unknown }).allowedPincodePrefixes;
  if (!Array.isArray(prefixes) || prefixes.length === 0) return false;
  return !prefixes.some((p) => typeof p === "string" && pincode.startsWith(p));
}
