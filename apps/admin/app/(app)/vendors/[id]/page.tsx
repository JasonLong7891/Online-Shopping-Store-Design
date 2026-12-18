import Link from "next/link";
import { notFound } from "next/navigation";
import { db, q, vendors, purchases, purchaseItems, products, stores, vendorPayments, eq, and, inArray, desc } from "@/lib/db";
import { rs, today } from "@store/core";
import type { PayMethod } from "@store/core/server";
import { getScope, audit } from "@/lib/session";
import { ProductImage } from "@store/ui";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

async function pay(f: FormData) {
  "use server";
  const { user, storeIds } = await getScope(["owner", "manager"]);
  const id = i(f, "purchaseId");
  await run(`/vendors/${i(f, "vendorId")}`, "Payment recorded", async () => {
    const [po] = await db.select().from(purchases).where(eq(purchases.id, id));
    if (!po || !storeIds.includes(po.storeId)) throw new Error("Purchase not found");
    await q.payVendor(id, i(f, "amount"), s(f, "method") as PayMethod, today());
    await audit(user.id, "vendor_payment", "purchase", po.poNumber, { amount: i(f, "amount") });
  });
}

export default async function Vendor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { storeIds } = await getScope(["owner", "manager"]);
  const [v] = await db.select().from(vendors).where(eq(vendors.id, Number(id)));
  if (!v) notFound();
  const pos = await db.select({ po: purchases, store: stores.name }).from(purchases).innerJoin(stores, eq(stores.id, purchases.storeId))
    .where(and(eq(purchases.vendorId, v.id), inArray(purchases.storeId, storeIds))).orderBy(desc(purchases.date)).limit(60);
  const items = pos.length ? await db.select({ i: purchaseItems, p: products }).from(purchaseItems).innerJoin(products, eq(products.id, purchaseItems.productId)).where(inArray(purchaseItems.purchaseId, pos.map((x) => x.po.id))) : [];
  const pays = pos.length ? await db.select().from(vendorPayments).where(inArray(vendorPayments.purchaseId, pos.map((x) => x.po.id))) : [];
  const t = today();
  return (
    <>
      <PageHead title={v.name} sub={`${v.mainCompany} · ${v.city} · ${v.contactPerson} ${v.phone} · ${v.defaultTerms === "credit" ? `credit ${v.creditDays} days` : "cash"}`}>
        <Link href="/vendors" className="btn-ghost">← All vendors</Link><Link href={`/vendors/new-purchase?vendor=${v.id}`} className="btn-primary">+ New purchase</Link>
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="space-y-4">
        {pos.map(({ po, store }) => {
          const due = po.total - po.amountPaid;
          return (
            <div key={po.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <b className="font-mono">{po.poNumber}</b><span className="text-sm text-mut">{new Date(po.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {store}</span>
                <span className={po.mode === "credit" ? "pill-info" : "pill-neutral"}>{po.mode}</span>
                <span className="ml-auto text-sm">Total <b className="num">{rs(po.total)}</b> · paid <b className="num">{rs(po.amountPaid)}</b> · {due ? <b className={po.dueDate < t ? "text-red-700" : "text-amber-700"}>due {rs(due)} by {new Date(po.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</b> : <span className="pill-ok">✓ settled</span>}</span>
              </div>
              <table className="mt-3 w-full"><thead><tr><th className="th">Item</th><th className="th text-right">Qty</th><th className="th text-right">Unit cost</th><th className="th">Made in</th><th className="th">Warranty</th></tr></thead>
                <tbody>{items.filter((x) => x.i.purchaseId === po.id).map(({ i: it, p }) => <tr key={it.id}><td className="td"><div className="flex items-center gap-2.5"><ProductImage sku={p.sku} image={p.image} name={p.name} className="size-9 shrink-0" imgClassName="p-0.5" fallbackSize="text-base" />{p.name}</div></td><td className="td text-right num">{it.qty}</td><td className="td text-right num">{rs(it.unitCost)}</td><td className="td">{it.yearOfManufacture}</td><td className="td">{it.warrantyMonths} months <span className="text-mut">· {it.warrantyDetails}</span></td></tr>)}</tbody></table>
              <div className="mt-2 text-xs text-mut">Payments: {pays.filter((p) => p.purchaseId === po.id).map((p) => `${rs(p.amount)} ${p.method} on ${p.date}`).join(" · ") || "none yet"}</div>
              {due > 0 && (
                <form action={pay} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="purchaseId" value={po.id} /><input type="hidden" name="vendorId" value={v.id} />
                  <label><span className="label">Pay amount</span><input name="amount" type="number" defaultValue={due} max={due} className="input w-40" /></label>
                  <label><span className="label">Method</span><select name="method" className="input w-40"><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="raast">Raast</option></select></label>
                  <button className="btn-dark">Record payment</button>
                </form>
              )}
            </div>
          );
        })}
        {!pos.length && <div className="card p-8 text-center text-mut">No purchases from this vendor yet.</div>}
      </div>
    </>
  );
}
