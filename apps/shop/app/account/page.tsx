import Link from "next/link";
import { redirect } from "next/navigation";
import { q, db, sales, desc, eq } from "@/lib/db";
import { rs, today } from "@store/core";
import { Empty, StatusPill } from "@store/ui";
import { currentCustomer } from "@/lib/session";
import { signOut } from "./actions";
import { PayForm } from "./pay-form";

export const metadata = { title: "My installments" };
const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function AccountPage() {
  const me = await currentCustomer();
  if (!me) redirect("/account/login");
  const summaries = await q.planSummaries({ customerId: me.id, filter: "all" });
  const plans = (await Promise.all(summaries.map((s) => q.planWithSchedule(s.id)))).filter((p) => p !== null);
  const orders = await db.select().from(sales).where(eq(sales.customerId, me.id)).orderBy(desc(sales.createdAt)).limit(20);
  const t = today();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-extrabold tracking-tight">Assalam o Alaikum, {me.name.split(" ")[0]}</h1><p className="text-sm text-mut">{me.phone}</p></div>
        <form action={signOut}><button className="btn-ghost">Sign out</button></form>
      </div>

      <h2 className="mt-8 text-lg font-bold">My installment plans</h2>
      {!plans.length && <div className="mt-3"><Empty>You have no installment plans yet.</Empty></div>}
      <div className="mt-3 space-y-5">
        {plans.map((p) => {
          const paidCount = p.schedule.filter((r) => r.paidAmount >= r.amount).length;
          const next = p.schedule.find((r) => r.paidAmount < r.amount);
          const outstanding = p.schedule.reduce((s, r) => s + r.amount - r.paidAmount, 0);
          const overdue = p.schedule.filter((r) => r.dueDate < t && r.paidAmount < r.amount);
          return (
            <div key={p.plan.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <b className="text-base">{p.items.map((i) => `${i.image} ${i.name}`).join(", ")}</b>
                  <p className="text-sm text-mut">Plan {p.plan.planNumber} · {p.store.name} · {rs(p.plan.monthlyAmount)}/mo × {p.plan.months}</p>
                </div>
                {p.plan.status === "completed" ? <StatusPill status="completed" /> : overdue.length ? <span className="pill-bad">! {overdue.length} overdue</span> : <span className="pill-ok">On track</span>}
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-gradient-to-r from-pay to-amber-400" style={{ width: `${(paidCount / p.plan.months) * 100}%` }} /></div>
              <div className="mt-1 flex justify-between text-xs text-mut"><span>{paidCount} of {p.plan.months} paid</span><span>{rs(outstanding)} left</span></div>
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
                {p.schedule.map((r) => {
                  const paid = r.paidAmount >= r.amount, late = !paid && r.dueDate < t;
                  return <div key={r.id} title={`${fmt(r.dueDate)} · ${rs(r.amount)}`} className={`rounded-lg p-1.5 text-center text-[10px] ${paid ? "bg-green-100 text-green-800" : late ? "bg-red-100 text-red-800" : r === next ? "bg-orange-100 font-bold text-orange-800" : "bg-gray-100 text-mut"}`}>
                    <div className="font-semibold">{new Date(r.dueDate).toLocaleDateString("en-GB", { month: "short" })}</div>{paid ? "✓" : late ? "!" : "·"}
                  </div>;
                })}
              </div>
              {next && p.plan.status === "active" && (
                <div className="mt-4 border-t border-line pt-4">
                  <p className="mb-2 text-sm">Next payment <b>{rs(next.amount - next.paidAmount)}</b> due <b>{fmt(next.dueDate)}</b></p>
                  <PayForm planId={p.plan.id} nextAmount={overdue.reduce((s, r) => s + r.amount - r.paidAmount, 0) || next.amount - next.paidAmount} outstanding={outstanding} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="mt-10 text-lg font-bold">My orders</h2>
      <div className="card mt-3 overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Invoice</th><th className="th">Date</th><th className="th">Type</th><th className="th text-right">Total</th><th className="th"></th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}><td className="td font-mono">{o.invoiceNumber}</td><td className="td">{o.createdAt.toLocaleDateString("en-GB")}</td><td className="td">{o.mode === "installment" ? "Installments" : "Paid in full"}</td><td className="td text-right num">{rs(o.total)}</td><td className="td"><Link href={`/order/${o.invoiceNumber}`} className="text-brand">Receipt</Link></td></tr>
          ))}</tbody></table>
      </div>
    </div>
  );
}
