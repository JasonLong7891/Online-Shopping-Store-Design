import { db, stores, cameras, products, storeStock, sql, asc } from "@/lib/db";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Stores" };
const CAMS = ["Entrance", "Cash counter 1", "Sales floor", "Stockroom"];

async function addStore(f: FormData) {
  "use server";
  const { user } = await getScope(["owner"]);
  await run("/stores", "Store added. It now appears in every report, the shop and the store switcher.", async () => {
    const code = s(f, "code").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (!code || s(f, "name").length < 2) throw new Error("Enter a name and a short code");
    await db.transaction(async (tx) => {
      const [st] = await tx.insert(stores).values({ code, name: s(f, "name"), city: s(f, "city"), address: s(f, "address"), phone: s(f, "phone"), fbrPosId: s(f, "fbrPosId") || null }).returning();
      const ps = await tx.select({ id: products.id }).from(products);
      if (ps.length) await tx.insert(storeStock).values(ps.map((p) => ({ storeId: st.id, productId: p.id, qty: 0 })));
      const n = Math.min(16, Math.max(0, i(f, "cams")));
      if (n) await tx.insert(cameras).values(Array.from({ length: n }, (_, k) => ({ storeId: st.id, name: CAMS[k] ?? `Camera ${k + 1}`, streamKey: `${code.toLowerCase()}-${k + 1}`, sort: k, isOnline: false })));
      await audit(user.id, "create", "store", st.id, { code });
    });
  });
}
async function toggle(f: FormData) {
  "use server";
  const { user } = await getScope(["owner"]);
  await run("/stores", "Store updated", async () => {
    await db.update(stores).set({ isActive: s(f, "active") === "1" }).where(sql`id = ${i(f, "id")}`);
    await audit(user.id, s(f, "active") === "1" ? "reopen" : "close", "store", i(f, "id"));
  });
}

export default async function Stores({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  await getScope(["owner"]);
  const list = await db.select({ s: stores, cams: sql<number>`(select count(*) from cameras c where c.store_id = stores.id)`.mapWith(Number), staff: sql<number>`(select count(*) from user_store_access a where a.store_id = stores.id)`.mapWith(Number) }).from(stores).orderBy(asc(stores.id));
  return (
    <>
      <PageHead title="Stores" sub="Adding a store is a form, not new code. Stock, sales, cameras and reports pick it up automatically." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Code</th><th className="th">Store</th><th className="th">Address</th><th className="th">Phone</th><th className="th">FBR POS ID</th><th className="th text-right">Cameras</th><th className="th text-right">Staff</th><th className="th">Status</th></tr></thead>
          <tbody>{list.map(({ s: st, cams, staff }) => (
            <tr key={st.id}><td className="td font-mono">{st.code}</td><td className="td font-bold">{st.name}<div className="text-xs font-normal text-mut">{st.city}</div></td><td className="td text-mut">{st.address}</td><td className="td">{st.phone}</td><td className="td font-mono">{st.fbrPosId ?? <span className="pill-warn">missing</span>}</td><td className="td text-right">{cams}</td><td className="td text-right">{staff}</td>
              <td className="td"><form action={toggle} className="flex items-center gap-2"><input type="hidden" name="id" value={st.id} /><input type="hidden" name="active" value={st.isActive ? "0" : "1"} />{st.isActive ? <span className="pill-ok">Open</span> : <span className="pill-neutral">Closed</span>}<button className="text-xs text-mut hover:text-ink">{st.isActive ? "Close" : "Reopen"}</button></form></td></tr>))}</tbody></table>
      </div>
      <form action={addStore} className="card mt-5 grid items-end gap-3 p-5 md:grid-cols-4">
        <b className="md:col-span-4">+ Add a new store</b>
        <label><span className="label">Store name</span><input name="name" required className="input" placeholder="Model Town" /></label>
        <label><span className="label">Short code</span><input name="code" required className="input" placeholder="MDL" /></label>
        <label><span className="label">City</span><input name="city" required defaultValue="Lahore" className="input" /></label>
        <label><span className="label">Phone</span><input name="phone" className="input" /></label>
        <label className="md:col-span-2"><span className="label">Address</span><input name="address" className="input" /></label>
        <label><span className="label">FBR POS ID</span><input name="fbrPosId" className="input" placeholder="From IRIS after registering the POS" /></label>
        <label><span className="label">Number of cameras</span><input name="cams" type="number" min={0} max={16} defaultValue={4} className="input" /></label>
        <button className="btn-primary md:col-start-4">Add store</button>
      </form>
    </>
  );
}
