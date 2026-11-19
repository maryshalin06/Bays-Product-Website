import { put } from "@vercel/blob";
import crypto from "node:crypto";
import { fail, json, sameOrigin } from "@/lib/http";
import { assertPermission, ForbiddenError } from "@/lib/auth/guards";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX = 5 * 1024 * 1024;

/** Product photo upload to Vercel Blob. Enabled when BLOB_READ_WRITE_TOKEN is set (added automatically when a Blob store is connected in Vercel). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  try {
    await assertPermission("products.write");
  } catch (e) {
    if (e instanceof ForbiddenError) return fail(e.message, 403);
    throw e;
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return fail("Photo uploads aren't set up yet. Paste an image link instead.", 503);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("No file received.", 422);
  const ext = TYPES[file.type];
  if (!ext) return fail("Use a JPG, PNG, WebP or AVIF image.", 415);
  if (file.size > MAX) return fail("Images must be under 5 MB.", 413);

  const blob = await put(`products/${crypto.randomUUID()}.${ext}`, file, { access: "public", contentType: file.type });
  return json({ url: blob.url });
}

export async function GET() {
  return json({ enabled: !!process.env.BLOB_READ_WRITE_TOKEN });
}
