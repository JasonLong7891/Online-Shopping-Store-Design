import { db, q, sales, saleItems, products, returns, stores, inArray, eq, desc } from "@/lib/db";
import { rs } from "@store/core";
import type { PayMethod } from "@store/core/server";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Returns" };

async function saveReturn(f: FormData) {
  "use server";
  const { user } = await getScope(["owner", "manager"]);
  const inv = s(f, "invoice");
  await run(`/returns?invoice=${inv}`, "Return saved", async () => {
    const [sale] = await db.select().from(sales).where(eq(sales.invoiceNumber, inv));
    if (!sale || !user.stores.some((st) => st.id === sale.storeId)) throw new Error("Invoice not found");
    await q.recordReturn({ saleId: sale.id, productId: i(f, "productId"), qty: i(f, "qty"), refundAmount: i(f, "refund"), reason: s(f, "reason"), restock: f.get("restock") === "on", method: s(f, "method") as PayMethod }, user.id);
    await audit(user.id, "return", "sale", inv, { productId: i(f, "productId"), refund: i(f, "refund") });
  });
}

export default async function Returns({ searchParams }: { searchParams: Promise<{ invoice?: string; ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { storeIds } = await getScope(["owner", "manager"]);
  const inv = sp.invoice?.trim().toUpperCase();
  const [sale] = inv ? await db.select().from(sales).where(eq(sales.invoiceNumber, inv)) : [];
  const items = sale && storeIds.includes(sale.storeId) ? await db.select({ i: saleItems, p: products }).from(saleItems).innerJoin(products, eq(products.id, saleItems.productId)).where(eq(saleItems.saleId, sale.id)) : [];
  const recent = await db.select({ r: returns, p: products.name, st: stores.name, inv: sales.invoiceNumber }).from(returns).innerJoin(products, eq(products.id, returns.productId)).innerJoin(stores, eq(stores.id, returns.storeId)).innerJoin(sales, eq(sales.id, returns.saleId))
    .where(inArray(returns.storeId, storeIds)).orderBy(desc(returns.id)).limit(30);
  return (
    <>
      <PageHead title="Returns" sub="Find the invoice, choose the item, refund and put it back in stock if it can be sold again" />
      <Flash ok={sp.ok} err={sp.err} />
      <form className="card flex gap-2 p-5"><input name="invoice" defaultValue={inv} placeholder="Invoice number, e.g. INV-2026-18421" className="input max-w-sm" /><button className="btn-dark">Find</button></form>
      {inv && !items.length && <p className="mt-3 text-sm text-mut">No invoice {inv} in your stores.</p>}
      {items.length > 0 && (
        <form action={saveReturn} className="card mt-4 grid items-end gap-3 p-5 md:grid-cols-6">
          <input type="hidden" name="invoice" value={inv} />
          <label className="md:col-span-2"><span className="label">Item</span><select name="productId" className="input">{items.map(({ i: it, p }) => <option key={it.id} value={p.id}>{p.name} · {it.qty} × {rs(it.unitPrice)}</option>)}</select></label>
          <label><span className="label">Qty</span><input name="qty" type="number" min={1} defaultValue={1} className="input" /></label>
          <label><span className="label">Refund (Rs)</span><input name="refund" type="number" min={0} defaultValue={items[0].i.unitPrice} className="input" /></label>
          <label><span className="label">Refund via</span><select name="method" className="input"><option value="cash">Cash</option><option value="bank_transfer">Bank</option><option value="jazzcash">JazzCash</option></select></label>
          <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" name="restock" defaultChecked className="size-4" /> Back to stock</label>
          <label className="md:col-span-5"><span className="label">Reason</span><input name="reason" required className="input" placeholder="Faulty on arrival, exchanged" /></label>
          <button className="btn-primary">Save return</button>
        </form>
      )}
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Date</th><th className="th">Invoice</th><th className="th">Store</th><th className="th">Item</th><th className="th text-right">Qty</th><th className="th text-right">Refund</th><th className="th">Reason</th><th className="th">Stock</th></tr></thead>
          <tbody>{recent.map(({ r, p, st, inv: iv }) => <tr key={r.id}><td className="td">{r.createdAt.toLocaleDateString("en-GB")}</td><td className="td font-mono text-xs">{iv}</td><td className="td">{st}</td><td className="td">{p}</td><td className="td text-right">{r.qty}</td><td className="td text-right num">{rs(r.refundAmount)}</td><td className="td text-mut">{r.reason}</td><td className="td">{r.restock ? <span className="pill-ok">Restocked</span> : <span className="pill-neutral">Written off</span>}</td></tr>)}
            {!recent.length && <tr><td colSpan={8} className="td py-8 text-center text-mut">No returns yet</td></tr>}</tbody></table>
      </div>
    </>
  );
}
