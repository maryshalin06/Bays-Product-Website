import type { OrderStatus } from "@/generated/prisma/enums";

/** Customer-facing order status labels and the progress steps shown on the order page. */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PLACED: "Order placed",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURN_REQUESTED: "Return requested",
  RETURNED: "Returned",
};

export const ORDER_STEPS: OrderStatus[] = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

export const STATUS_TONE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-turmeric/30 text-forest",
  PLACED: "bg-cobalt/10 text-cobalt",
  CONFIRMED: "bg-cobalt/10 text-cobalt",
  PACKED: "bg-cobalt/10 text-cobalt",
  SHIPPED: "bg-forest-100 text-forest",
  DELIVERED: "bg-forest text-cream",
  CANCELLED: "bg-chilli/10 text-chilli",
  RETURN_REQUESTED: "bg-terracotta/20 text-forest",
  RETURNED: "bg-cream-300 text-forest",
};

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}
