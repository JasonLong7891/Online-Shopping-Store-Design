import { q } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Called every few minutes by the scheduler container: resends invoices that did not reach FBR. */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Forbidden", { status: 403 });
  const n = await q.retryPendingFbr(200);
  return Response.json({ retried: n });
}
