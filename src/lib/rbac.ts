/** Role → permission matrix. Enforced server-side by `requirePermission` (see lib/auth/guards.ts). */
export type Role = "CUSTOMER" | "SUPER_ADMIN" | "STORE_MANAGER" | "INVENTORY_MANAGER" | "CUSTOMER_SUPPORT";

export const PERMISSIONS = [
  "dashboard.view",
  "products.read", "products.write", "products.publish",
  "categories.write",
  "inventory.read", "inventory.write",
  "orders.read", "orders.write", "orders.refund", "orders.export",
  "customers.read",
  "marketing.write", "discounts.write", "settings.write",
  "refill.write",
  "staff.manage", "audit.read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL = [...PERMISSIONS] as Permission[];

const matrix: Record<Role, Permission[]> = {
  CUSTOMER: [],
  SUPER_ADMIN: ALL,
  STORE_MANAGER: ALL.filter((p) => p !== "staff.manage" && p !== "audit.read"),
  INVENTORY_MANAGER: ["dashboard.view", "products.read", "inventory.read", "inventory.write", "orders.read"],
  CUSTOMER_SUPPORT: ["dashboard.view", "products.read", "orders.read", "orders.write", "customers.read"],
};

export const STAFF_ROLES: Role[] = ["SUPER_ADMIN", "STORE_MANAGER", "INVENTORY_MANAGER", "CUSTOMER_SUPPORT"];

export const isStaffRole = (r: string): r is Role => (STAFF_ROLES as string[]).includes(r);
export const can = (role: Role, permission: Permission) => matrix[role]?.includes(permission) ?? false;
export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: "Customer",
  SUPER_ADMIN: "Super Admin",
  STORE_MANAGER: "Store Manager",
  INVENTORY_MANAGER: "Inventory Manager",
  CUSTOMER_SUPPORT: "Customer Support",
};
