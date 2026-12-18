import Link from "next/link";
import { db, q, products, categories, storeStock, inArray, eq, asc } from "@/lib/db";
import { rs, rsShort } from "@store/core";
import { ProductImage, StatusPill } from "@store/ui";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Stock" };
type SP = Promise<{ f?: string; q?: string; ok?: string; err?: string }>;

async function adjust(f: FormData) {
  "use server";
  const { user, storeIds } = await getScope(["owner", "manager"]);
  const storeId = i(f, "storeId");
  await run("/stock", "Stock updated", async () => {
    if (!storeIds.includes(storeId)) throw new Error("Pick one of your stores");
    await q.adjustStock(storeId, i(f, "productId"), i(f, "change"), s(f, "note"), user.id);
    await audit(user.id, "stock_adjust", "product", i(f, "productId"), { storeId, change: i(f, "change"), note: s(f, "note") });
  });
}

export default async function StockPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { user, storeIds } = await getScope();
  const stores = user.stores.filter((st) => storeIds.includes(st.id));
  const [prods, stock] = await Promise.all([
    db.select({ p: products, cat: categories.name }).from(products).innerJoin(categories, eq(categories.id, products.categoryId)).where(eq(products.isActive, true)).orderBy(asc(categories.sort), asc(products.name)),
    db.select().from(storeStock).where(inArray(storeStock.storeId, storeIds)),
  ]);
  const qty = (pid: number, sid: number) => stock.find((x) => x.productId === pid && x.storeId === sid)?.qty ?? 0;
  let rows = prods.map(({ p, cat }) => {
    const per = stores.map((st) => qty(p.id, st.id));
    const low = per.some((v) => v <= p.reorderLevel);
    return { p, cat, per, total: per.reduce((a, b) => a + b, 0), status: per.some((v) => v === 0) ? "out" : low ? "reorder" : "ok" };
  });
  if (sp.f === "reorder") rows = rows.filter((r) => r.status !== "ok");
  if (sp.q) rows = rows.filter((r) => `${r.p.name} ${r.p.sku} ${r.p.brand}`.toLowerCase().includes(sp.q!.toLowerCase()));
  const value = rows.reduce((a, r) => a + r.total * r.p.costPrice, 0);
  const canEdit = user.role !== "cashier";
  return (
    <>
      <PageHead title="Stock" sub={`${rows.reduce((a, r) => a + r.total, 0)} units · ${rsShort(value)} at cost · reorder when a store falls to its level`}>
        <form className="flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Search product or SKU" className="input w-56 py-2" />{sp.f && <input type="hidden" name="f" value={sp.f} />}</form>
        <Link href="/stock" className={!sp.f ? "btn-dark py-2" : "btn-ghost py-2"}>All</Link>
        <Link href="/stock?f=reorder" className={sp.f === "reorder" ? "btn-dark py-2" : "btn-ghost py-2"}>⚠ Reorder only</Link>
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead><tr><th className="th">Product</th><th className="th">Category</th><th className="th text-right">Cost</th><th className="th text-right">Price</th>{stores.map((st) => <th key={st.id} className="th text-right">{st.name}</th>)}<th className="th text-right">Total</th><th className="th text-right">Reorder at</th><th className="th">Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.p.id} className="hover:bg-gray-50">
                <td className="td"><div className="flex items-center gap-3"><ProductImage sku={r.p.sku} image={r.p.image} name={r.p.name} className="size-10 shrink-0" imgClassName="p-0.5" fallbackSize="text-lg" /><div><b>{r.p.name}</b><div className="text-xs text-mut">{r.p.sku} · {r.p.brand}</div></div></div></td>
                <td className="td text-mut">{r.cat}</td>
                <td className="td text-right num">{rs(r.p.costPrice)}</td>
                <td className="td text-right num">{rs(r.p.salePrice)}</td>
                {r.per.map((v, k) => <td key={k} className={`td text-right font-semibold num ${v === 0 ? "text-red-700" : v <= r.p.reorderLevel ? "text-amber-700" : ""}`}>{v}</td>)}
                <td className="td text-right font-bold num">{r.total}</td>
                <td className="td text-right text-mut num">{r.p.reorderLevel} (order {r.p.reorderQty})</td>
                <td className="td"><StatusPill status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canEdit && (
        <form action={adjust} className="card mt-5 grid items-end gap-3 p-5 md:grid-cols-[2fr_1fr_1fr_2fr_auto]">
          <b className="md:col-span-5">Adjust stock after a count (damaged, found, correction)</b>
          <label><span className="label">Product</span><select name="productId" className="input">{prods.map(({ p }) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label><span className="label">Store</span><select name="storeId" className="input">{stores.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}</select></label>
          <label><span className="label">Change (+/−)</span><input name="change" type="number" required className="input" placeholder="-1" /></label>
          <label><span className="label">Reason</span><input name="note" required className="input" placeholder="Damaged in stockroom" /></label>
          <button className="btn-primary">Save</button>
        </form>
      )}
    </>
  );
}
