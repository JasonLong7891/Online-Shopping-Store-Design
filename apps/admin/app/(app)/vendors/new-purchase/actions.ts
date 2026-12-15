"use server";
import { redirect } from "next/navigation";
import { q, type NewPurchase } from "@/lib/db";
import { getScope, audit } from "@/lib/session";

export async function savePurchase(p: NewPurchase): Promise<{ error?: string }> {
  const { user } = await getScope(["owner", "manager"]);
  if (!user.stores.some((s) => s.id === p.storeId)) return { error: "Pick one of your stores" };
  let po;
  try { po = await q.receivePurchase(p, user.id); }
  catch (e) { return { error: e instanceof Error ? e.message : "Could not save" }; }
  await audit(user.id, "purchase", "purchase", po.poNumber, { total: po.total, vendorId: p.vendorId });
  redirect(`/vendors/${p.vendorId}?ok=${encodeURIComponent(`${po.poNumber} saved and stock received`)}`);
}
