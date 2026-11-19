/**
 * Seeds a fresh database (see src/lib/store-setup.ts for what it loads).
 * Run with:  npm run db:seed   — needs DATABASE_URL, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedAdmin, seedStore } from "../src/lib/store-setup";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  await seedAdmin(db, { email: process.env.SEED_ADMIN_EMAIL, password: process.env.SEED_ADMIN_PASSWORD });
  await seedStore(db);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
