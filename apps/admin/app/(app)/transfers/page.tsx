import { db, q, products, stores, stockMovements, users, inArray, eq, desc, and } from "@/lib/db";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, i } from "@/lib/form";

export const metadata = { title: "Transfers" };

async function transfer(f: FormData) {
  "use server";
  const { user } = await getScope(["owner", "manager"]);
  const from = i(f, "from"), to = i(f, "to");
  await run("/transfers", "Transfer done. Stock moved between stores.", async () => {
    if (![from, to].every((id) => user.stores.some((st) => st.id === id))) throw new Error("You can only move stock between your stores");
    const ref = await q.transferStock(from, to, i(f, "productId"), i(f, "qty"), user.id);
    await audit(user.id, "transfer", "stock", ref, { from, to, productId: i(f, "productId"), qty: i(f, "qty") });
  });
}

export default async function Transfers({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { user, storeIds } = await getScope(["owner", "manager"]);
  const prods = await db.select().from(products).where(eq(products.isActive, true)).orderBy(products.name);
  const moves = await db.select({ m: stockMovements, p: products.name, s: stores.name, u: users.name }).from(stockMovements)
    .innerJoin(products, eq(products.id, stockMovements.productId)).innerJoin(stores, eq(stores.id, stockMovements.storeId)).leftJoin(users, eq(users.id, stockMovements.userId))
    .where(and(inArray(stockMovements.storeId, storeIds), inArray(stockMovements.reason, ["transfer_in", "transfer_out"]))).orderBy(desc(stockMovements.id)).limit(40);
  return (
    <>
      <PageHead title="Transfers" sub="Move stock from a store that has extra to one that is running low" />
      <Flash ok={sp.ok} err={sp.err} />
      <form action={transfer} className="card grid items-end gap-3 p-5 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <label><span className="label">Product</span><select name="productId" className="input">{prods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label><span className="label">From</span><select name="from" className="input">{user.stores.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}</select></label>
        <label><span className="label">To</span><select name="to" defaultValue={user.stores[1]?.id} className="input">{user.stores.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}</select></label>
        <label><span className="label">Quantity</span><input name="qty" type="number" min={1} defaultValue={1} className="input" /></label>
        <button className="btn-primary">⇄ Transfer</button>
      </form>
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Date</th><th className="th">Ref</th><th className="th">Product</th><th className="th">Store</th><th className="th text-right">Qty</th><th className="th">By</th></tr></thead>
          <tbody>{moves.map(({ m, p, s, u }) => <tr key={m.id}><td className="td">{m.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}</td><td className="td font-mono text-xs">{m.ref}</td><td className="td">{p}</td><td className="td">{s}</td><td className={`td text-right font-bold num ${m.qtyChange < 0 ? "text-red-700" : "text-green-700"}`}>{m.qtyChange > 0 ? "+" : ""}{m.qtyChange}</td><td className="td text-mut">{u}</td></tr>)}
            {!moves.length && <tr><td colSpan={6} className="td py-8 text-center text-mut">No transfers yet</td></tr>}</tbody></table>
      </div>
    </>
  );
}
