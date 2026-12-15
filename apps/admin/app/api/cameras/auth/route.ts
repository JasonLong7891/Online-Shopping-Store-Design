import { createHmac, timingSafeEqual } from "node:crypto";
export const dynamic = "force-dynamic";

/**
 * MediaMTX calls this before anyone publishes or watches a stream (authMethod: http).
 * - Store camera boxes publish with CAMERA_PUBLISH_USER / CAMERA_PUBLISH_PASS.
 * - Viewers need the short-lived signed link the admin's Cameras page creates (?exp=…&sig=…).
 * Any 2xx allows, anything else denies.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { user?: string; password?: string; action?: string; path?: string; query?: string };
  if (b.action === "publish") {
    const ok = !!process.env.CAMERA_PUBLISH_PASS && b.user === process.env.CAMERA_PUBLISH_USER && b.password === process.env.CAMERA_PUBLISH_PASS;
    return new Response(null, { status: ok ? 200 : 401 });
  }
  if (b.action === "read") {
    const q = new URLSearchParams(b.query ?? "");
    const exp = Number(q.get("exp")), sig = q.get("sig") ?? "";
    if (!b.path || !exp || exp < Date.now() / 1000) return new Response(null, { status: 401 });
    const want = createHmac("sha256", process.env.CAMERA_SIGNING_SECRET ?? "").update(`${b.path}:${exp}`).digest("hex").slice(0, 32);
    const ok = sig.length === want.length && timingSafeEqual(Buffer.from(sig), Buffer.from(want));
    return new Response(null, { status: ok ? 200 : 401 });
  }
  return new Response(null, { status: 401 });
}
