import { z } from "zod";

export const PINCODE_RE = /^[1-9][0-9]{5}$/;
export const INDIAN_MOBILE_RE = /^[6-9][0-9]{9}$/;

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

const trimmed = (max: number, min = 1) => z.string().trim().min(min).max(max);

export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=[6-9]\d{9}$)/, ""))
  .pipe(z.string().regex(INDIAN_MOBILE_RE, "Enter a valid 10-digit Indian mobile number"));

export const addressSchema = z.object({
  fullName: trimmed(80, 2),
  phone: phoneSchema,
  line1: trimmed(120, 3),
  line2: z.string().trim().max(120).optional().or(z.literal("")),
  landmark: z.string().trim().max(80).optional().or(z.literal("")),
  city: trimmed(60, 2),
  state: z.enum(INDIAN_STATES, { message: "Choose a state or union territory" }),
  pincode: z.string().trim().regex(PINCODE_RE, "Enter a valid 6-digit PIN code"),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128)
  .refine((p) => /[a-zA-Z]/.test(p) && /[0-9]/.test(p), "Include at least one letter and one number");

export const cartLineSchema = z.object({
  variantId: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(50),
});
export const cartLinesSchema = z.array(cartLineSchema).max(50);
export type CartLineInput = z.infer<typeof cartLineSchema>;

export const checkoutSchema = z.object({
  email: emailSchema,
  phone: phoneSchema.optional(),
  address: addressSchema,
  lines: cartLinesSchema.min(1, "Your cart is empty"),
  discountCode: z.string().trim().toUpperCase().max(40).optional().or(z.literal("")),
  note: z.string().trim().max(300).optional().or(z.literal("")),
  acceptTerms: z.literal(true, { message: "Please accept the terms to continue" }),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
