import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export async function audit(params: {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
}) {
  try {
    await db.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? null,
        metadata: params.metadata ?? undefined,
        ip: params.ip ?? null,
      },
    });
  } catch (err) {
    // Auditing must never break the business action, but failures must be visible.
    console.error("[audit] failed to write audit log", err);
  }
}
