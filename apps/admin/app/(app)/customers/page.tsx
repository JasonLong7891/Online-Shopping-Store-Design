import Link from "next/link";
import { db, sql } from "@/lib/db";
import { rs } from "@store/core";
import { getScope } from "@/lib/session";
import { PageHead } from "@/components/page-head";

export const metadata = { title: "Customers" };
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const { storeIds } = await getScope();
  const ids = sql.join(storeIds.map((x) => sql`${x}`), sql`, `);
  const term = sp.q?.trim() ? `%${sp.q.trim()}%` : null;
  const rows = (await db.execute(sql`
    select c.id, c.name, c.phone, c.cnic, c.city, c.password_hash is not null as online,
      count(distinct s.id) as orders, coalesce(sum(s.total),0) as spent, max(s.created_at) as last,
      (select count(*) from installment_plans p where p.customer_id = c.id and p.status='active') as plans,
      (select coalesce(sum(sc.amount - sc.paid_amount),0) from installment_schedule sc join installment_plans p on p.id = sc.plan_id where p.customer_id = c.id and sc.due_date < current_date) as overdue
    from customers c join sales s on s.customer_id = c.id and s.store_id in (${ids})
    ${term ? sql`where c.name ilike ${term} or c.phone ilike ${term} or c.cnic ilike ${term}` : sql``}
    group by c.id order by spent desc limit 200`)) as unknown as Record<string, string>[];
  return (
    <>
      <PageHead title="Customers" sub={`${rows.length} customers who bought from ${storeIds.length > 1 ? "your stores" : "this store"}`}>
        <form><input name="q" defaultValue={sp.q} placeholder="Name, phone or CNIC" className="input w-64 py-2" /></form>
      </PageHead>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px]"><thead><tr><th className="th">Customer</th><th className="th">Phone</th><th className="th">CNIC</th><th className="th">City</th><th className="th text-right">Orders</th><th className="th text-right">Total spent</th><th className="th">Active plans</th><th className="th text-right">Overdue</th><th className="th">Last visit</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="hover:bg-gray-50"><td className="td font-semibold">{r.name}{String(r.online) === "true" && <span className="pill-info ml-2">online account</span>}</td><td className="td">{r.phone}</td><td className="td text-mut">{r.cnic ?? "—"}</td><td className="td">{r.city}</td>
              <td className="td text-right num">{r.orders}</td><td className="td text-right font-semibold num">{rs(Number(r.spent))}</td>
              <td className="td">{Number(r.plans) ? <Link href={`/installments?f=active&q=${r.phone}`} className="pill-pay">{r.plans} plan{Number(r.plans) > 1 ? "s" : ""}</Link> : "—"}</td>
              <td className={`td text-right num ${Number(r.overdue) ? "font-bold text-red-700" : ""}`}>{Number(r.overdue) ? rs(Number(r.overdue)) : "—"}</td>
              <td className="td text-mut">{new Date(r.last).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td></tr>))}</tbody></table>
      </div>
    </>
  );
}
