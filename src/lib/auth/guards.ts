import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { can, isStaffRole, type Permission, type Role } from "@/lib/rbac";

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  role: Role;
}

/** Fresh user record for the signed-in session. Roles are always read from the DB, never trusted from the JWT. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const u = await db.user.findUnique({ where: { id }, select: { id: true, email: true, name: true, phone: true, role: true, isActive: true } });
  if (!u || !u.isActive) return null;
  return { id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role as Role };
});

export async function requireUser(next = "/account"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For admin pages: redirects anonymous users to sign-in; hides the area from non-staff and under-privileged staff. */
export async function requirePermission(permission: Permission, next = "/admin"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!isStaffRole(user.role) || !can(user.role, permission)) notFound();
  return user;
}

export class ForbiddenError extends Error {
  constructor() {
    super("You don't have permission to do that.");
  }
}

/** For server actions and API routes: throws instead of redirecting. */
export async function assertPermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role) || !can(user.role, permission)) throw new ForbiddenError();
  return user;
}
