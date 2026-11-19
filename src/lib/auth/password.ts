import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const COST = 12;
// Pre-computed hash used to equalise timing when the account doesn't exist.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5Yk9WjQy0v8k0mJ0cB5S0N7p3m9T7xe";

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);

export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(plain, DUMMY_HASH).catch(() => false);
    return false;
  }
  return bcrypt.compare(plain, hash);
}

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");
