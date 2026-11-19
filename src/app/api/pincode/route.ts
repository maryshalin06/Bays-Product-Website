import { fail, json, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { checkPincode } from "@/lib/serviceability";

export async function GET(req: Request) {
  if (!rateLimit(`pin:${clientIp(req)}`, 60, 60_000)) return fail("Too many requests.", 429);
  const code = new URL(req.url).searchParams.get("code") ?? "";
  return json(await checkPincode(code.trim()));
}
