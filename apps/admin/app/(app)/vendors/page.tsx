import Link from "next/link";
import { db, vendors, sql } from "@/lib/db";
import { rs, rsShort } from "@store/core";
import { Stat } from "@store/ui";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Vendors" };

async function addVendor(f: FormData) {
  "use server";
  const { user } = await getScope(["owner", "manager"]);
  await run("/vendors", "Vendor added", async () => {
    if (s(f, "name").length < 2) throw new Error("Enter the vendor name");
    const [v] = await db.insert(vendors).values({ name: s(f, "name"), city: s(f, "city"), mainCompany: s(f, "mainCompany"), contactPerson: s(f, "contact"), phone: s(f, "phone"), defaultTerms: s(f, "terms") === "credit" ? "credit" : "cash", creditDays: i(f, "creditDays") }).returning();
    await audit(user.id, "create", "vendor", v.id, { name: v.name });
  });
}

export default async function Vendors({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { storeIds } = await getScope(["owner", "manager"]);
  const ids = sql.join(storeIds.map((x) => sql`${x}`), sql`, `);
  const rows = (await db.execute(sql`
    select v.*, count(p.id) as pos, coalesce(sum(p.total),0) as purchased, coalesce(sum(p.amount_paid),0) as paid,
      coalesce(sum(p.total - p.amount_paid),0) as due, coalesce(sum(p.total - p.amount_paid) filter (where p.due_date < current_date),0) as overdue,
      min(p.due_date) filter (where p.total > p.amount_paid) as next_due,
      (select string_agg(distinct c.name, ', ') from purchase_items pi join products pr on pr.id = pi.product_id join categories c on c.id = pr.category_id join purchases p2 on p2.id = pi.purchase_id where p2.vendor_id = v.id) as material
    from vendors v left join purchases p on p.vendor_id = v.id and p.store_id in (${ids})
    group by v.id order by due desc, purchased desc`)) as unknown as Record<string, string>[];
  const tot = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
  return (
    <>
      <PageHead title="Vendors" sub="Who supplies you, what you bought, what you paid and what you still owe">
        <Link href="/vendors/new-purchase" className="btn-primary">+ Receive goods (new purchase)</Link>
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Vendors" value={rows.length} note="active suppliers" />
        <Stat label="Purchased (all time)" value={rsShort(tot("purchased"))} />
        <Stat label="Amount due" value={rsShort(tot("due"))} note="on credit purchases" tone="warn" />
        <Stat label="Past due date" value={rsShort(tot("overdue"))} note={tot("overdue") ? "pay these first" : "nothing late"} tone={tot("overdue") ? "bad" : "ok"} />
      </div>
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full min-w-[1000px]">
          <thead><tr><th className="th">Vendor</th><th className="th">City</th><th className="th">Main company</th><th className="th">Material</th><th className="th">Terms</th><th className="th text-right">Purchased</th><th className="th text-right">Paid</th><th className="th text-right">Due</th><th className="th">Next due</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="hover:bg-gray-50">
              <td className="td"><Link href={`/vendors/${r.id}`} className="font-bold text-brand-ink">{r.name}</Link><div className="text-xs text-mut">{r.contact_person} · {r.phone}</div></td>
              <td className="td">{r.city}</td><td className="td">{r.main_company}</td><td className="td max-w-[200px] truncate text-mut" title={r.material}>{r.material}</td>
              <td className="td">{r.default_terms === "credit" ? <span className="pill-info">Credit {r.credit_days}d</span> : <span className="pill-neutral">Cash</span>}</td>
              <td className="td text-right num">{rs(Number(r.purchased))}</td><td className="td text-right num">{rs(Number(r.paid))}</td>
              <td className={`td text-right font-bold num ${Number(r.overdue) ? "text-red-700" : Number(r.due) ? "text-amber-700" : ""}`}>{rs(Number(r.due))}</td>
              <td className="td">{r.next_due ? new Date(r.next_due).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <form action={addVendor} className="card mt-5 grid items-end gap-3 p-5 md:grid-cols-4">
        <b className="md:col-span-4">Add a vendor</b>
        <label><span className="label">Name</span><input name="name" required className="input" /></label>
        <label><span className="label">Operating city</span><input name="city" required className="input" defaultValue="Lahore" /></label>
        <label><span className="label">Main company / brand</span><input name="mainCompany" required className="input" /></label>
        <label><span className="label">Contact person</span><input name="contact" className="input" /></label>
        <label><span className="label">Phone</span><input name="phone" className="input" /></label>
        <label><span className="label">Usual terms</span><select name="terms" className="input"><option value="cash">Cash</option><option value="credit">Credit</option></select></label>
        <label><span className="label">Credit days</span><input name="creditDays" type="number" defaultValue={30} className="input" /></label>
        <button className="btn-primary">Add vendor</button>
      </form>
    </>
  );
}
