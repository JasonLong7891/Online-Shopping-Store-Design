import Link from "next/link";
import { db, q, products, categories, storeStock, inArray, eq, asc, and, or, ilike, sql } from "@/lib/db";
import { rs, rsShort } from "@store/core";
import { ProductImage, StatusPill } from "@store/ui";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Stock" };
type SP = Promise<{ f?: string; q?: string; c?: string; page?: string; ok?: string; err?: string }>;
const PER_PAGE = 50;

/** Where a form should send the user back to: the same list, minus the old message. */
const backTo = (f: FormData) => {
  const back = s(f, "back");
  return back.startsWith("/stock") ? back : "/stock";
};

async function adjust(f: FormData) {
  "use server";
  const { user, storeIds } = await getScope(["owner", "manager"]);
  const storeId = i(f, "storeId");
  await run(backTo(f), "Stock updated", async () => {
    if (!storeIds.includes(storeId)) throw new Error("Pick one of your stores");
    await q.adjustStock(storeId, i(f, "productId"), i(f, "change"), s(f, "note"), user.id);
    await audit(user.id, "stock_adjust", "product", i(f, "productId"), { storeId, change: i(f, "change"), note: s(f, "note") });
  });
}

async function setPrice(f: FormData) {
  "use server";
  const { user } = await getScope(["owner", "manager"]);
  await run(backTo(f), "Price updated", async () => {
    const price = i(f, "price");
    if (price <= 0) throw new Error("Enter a price above zero");
    const [p] = await db.update(products).set({ salePrice: price }).where(eq(products.id, i(f, "productId"))).returning({ id: products.id, cost: products.costPrice });
    if (!p) throw new Error("Product not found");
    await audit(user.id, "price_change", "product", p.id, { price, belowCost: price < p.cost });
  });
}

export default async function StockPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { user, storeIds } = await getScope();
  const stores = user.stores.filter((st) => storeIds.includes(st.id));
  const cats = await q.listCategories();
  const cat = cats.find((c) => c.slug === sp.c);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  // Filters run in the database, so the page stays fast with thousands of imported products.
  const ids = storeIds.length ? sql.join(storeIds.map((id) => sql`${id}`), sql`, `) : sql`null`;
  const inStores = sql`(select coalesce(sum(ss.qty), 0) from store_stock ss where ss.product_id = ${products.id} and ss.store_id in (${ids}))`;
  const where = [eq(products.isActive, true)];
  for (const w of (sp.q ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6)) {
    where.push(or(ilike(products.name, `%${w}%`), ilike(products.sku, `%${w}%`), ilike(products.brand, `%${w}%`))!);
  }
  if (cat) where.push(or(eq(products.categoryId, cat.id), eq(categories.parentId, cat.id))!);
  if (sp.f === "reorder") {
    where.push(sql`exists (select 1 from stores st where st.id in (${ids}) and coalesce((select qty from store_stock ss where ss.store_id = st.id and ss.product_id = ${products.id}), 0) <= ${products.reorderLevel})`);
  }
  const filter = and(...where);
  const groupSort = sql`coalesce((select pc.sort from categories pc where pc.id = ${categories.parentId}), ${categories.sort})`;
  const [list, [totals]] = await Promise.all([
    db.select({ p: products, cat: categories.name }).from(products).innerJoin(categories, eq(categories.id, products.categoryId))
      .where(filter).orderBy(groupSort, asc(categories.sort), asc(products.name)).limit(PER_PAGE).offset((page - 1) * PER_PAGE),
    db.select({
      n: sql<number>`count(*)`.mapWith(Number),
      units: sql<number>`coalesce(sum(${inStores}), 0)`.mapWith(Number),
      value: sql<number>`coalesce(sum(${inStores} * ${products.costPrice}), 0)`.mapWith(Number),
    }).from(products).innerJoin(categories, eq(categories.id, products.categoryId)).where(filter),
  ]);
  const stock = list.length && storeIds.length
    ? await db.select().from(storeStock).where(and(inArray(storeStock.storeId, storeIds), inArray(storeStock.productId, list.map((r) => r.p.id))))
    : [];
  const qtyBy = new Map(stock.map((x) => [`${x.productId}:${x.storeId}`, x.qty]));
  const rows = list.map(({ p, cat }) => {
    const per = stores.map((st) => qtyBy.get(`${p.id}:${st.id}`) ?? 0);
    const low = per.some((v) => v <= p.reorderLevel);
    return { p, cat, per, total: per.reduce((a, b) => a + b, 0), status: per.some((v) => v === 0) ? "out" : low ? "reorder" : "ok" };
  });

  const pages = Math.max(1, Math.ceil(totals.n / PER_PAGE));
  const link = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ f: sp.f, q: sp.q, c: sp.c, page: sp.page, ...patch })) if (v) u.set(k, v);
    const str = u.toString();
    return str ? `/stock?${str}` : "/stock";
  };
  const back = link({});
  const canEdit = user.role !== "cashier";
  const tops = cats.filter((c) => !c.parentId);

  return (
    <>
      <PageHead title="Stock" sub={`${totals.n.toLocaleString("en-PK")} products · ${totals.units.toLocaleString("en-PK")} units · ${rsShort(totals.value)} at cost · reorder when a store falls to its level`}>
        <form className="flex flex-wrap gap-2">
          <input name="q" defaultValue={sp.q} placeholder="Search product, brand or SKU" className="input w-56 py-2" />
          <select name="c" defaultValue={sp.c ?? ""} className="input w-48 py-2" aria-label="Category">
            <option value="">All categories</option>
            {tops.map((t) => [
              <option key={t.id} value={t.slug}>{t.name}</option>,
              ...cats.filter((c) => c.parentId === t.id).map((c) => <option key={c.id} value={c.slug}>{"\u00a0\u00a0\u2013 "}{c.name}</option>),
            ])}
          </select>
          {sp.f && <input type="hidden" name="f" value={sp.f} />}
          <button className="btn-ghost py-2">Filter</button>
        </form>
        <Link href={link({ f: undefined, page: undefined })} className={!sp.f ? "btn-dark py-2" : "btn-ghost py-2"}>All</Link>
        <Link href={link({ f: "reorder", page: undefined })} className={sp.f === "reorder" ? "btn-dark py-2" : "btn-ghost py-2"}>⚠ Reorder only</Link>
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[980px]">
          <thead><tr><th className="th">Product</th><th className="th">Category</th><th className="th text-right">Cost</th><th className="th text-right">Price</th>{stores.map((st) => <th key={st.id} className="th text-right">{st.name}</th>)}<th className="th text-right">Total</th><th className="th text-right">Reorder at</th><th className="th">Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.p.id} className="hover:bg-gray-50">
                <td className="td"><div className="flex items-center gap-3"><ProductImage sku={r.p.sku} image={r.p.image} name={r.p.name} className="size-10 shrink-0" imgClassName="p-0.5" fallbackSize="text-lg" /><div><b>{r.p.name}</b><div className="text-xs text-mut">{r.p.sku} · {r.p.brand}{r.p.sourceUrl && <> · <a href={r.p.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">price source</a></>}</div></div></div></td>
                <td className="td text-mut">{r.cat}</td>
                <td className="td text-right num">{rs(r.p.costPrice)}</td>
                <td className="td text-right num">
                  {canEdit ? (
                    <form action={setPrice} className="flex items-center justify-end gap-1">
                      <input type="hidden" name="productId" value={r.p.id} /><input type="hidden" name="back" value={back} />
                      <input name="price" defaultValue={r.p.salePrice} inputMode="numeric" aria-label={`Price of ${r.p.name}`} className={`input w-24 px-2 py-1 text-right ${r.p.salePrice < r.p.costPrice ? "border-red-400" : ""}`} />
                      <button className="btn-ghost px-2 py-1 text-xs" title="Save price">Save</button>
                    </form>
                  ) : rs(r.p.salePrice)}
                </td>
                {r.per.map((v, k) => <td key={k} className={`td text-right font-semibold num ${v === 0 ? "text-red-700" : v <= r.p.reorderLevel ? "text-amber-700" : ""}`}>{v}</td>)}
                <td className="td text-right font-bold num">{r.total}</td>
                <td className="td text-right text-mut num">{r.p.reorderLevel} (order {r.p.reorderQty})</td>
                <td className="td"><StatusPill status={r.status} /></td>
              </tr>
            ))}
            {!rows.length && <tr><td className="td py-10 text-center text-mut" colSpan={7 + stores.length}>No products match. <Link href="/stock" className="underline">Clear filters</Link></td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-mut">Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, totals.n)} of {totals.n.toLocaleString("en-PK")}</span>
          <div className="flex gap-2">
            {page > 1 ? <Link href={link({ page: String(page - 1) })} className="btn-ghost py-2">← Previous</Link> : <span className="btn-ghost py-2 opacity-40">← Previous</span>}
            <span className="px-2 py-2 text-mut">Page {page} of {pages}</span>
            {page < pages ? <Link href={link({ page: String(page + 1) })} className="btn-ghost py-2">Next →</Link> : <span className="btn-ghost py-2 opacity-40">Next →</span>}
          </div>
        </div>
      )}
      {canEdit && rows.length > 0 && (
        <form action={adjust} className="card mt-5 grid items-end gap-3 p-5 md:grid-cols-[2fr_1fr_1fr_2fr_auto]">
          <b className="md:col-span-5">Adjust stock after a count (damaged, found, correction)<span className="ml-2 text-xs font-normal text-mut">Products on this page. Search above to find others.</span></b>
          <input type="hidden" name="back" value={back} />
          <label><span className="label">Product</span><select name="productId" className="input">{rows.map(({ p }) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label><span className="label">Store</span><select name="storeId" className="input">{stores.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}</select></label>
          <label><span className="label">Change (+/−)</span><input name="change" type="number" required className="input" placeholder="-1" /></label>
          <label><span className="label">Reason</span><input name="note" required className="input" placeholder="Damaged in stockroom" /></label>
          <button className="btn-primary">Save</button>
        </form>
      )}
    </>
  );
}
