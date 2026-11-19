import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

/** Single shared Prisma client (reused across hot reloads in dev). */
export const db: PrismaClient = globalForPrisma.prisma ?? (globalForPrisma.prisma = createClient());
