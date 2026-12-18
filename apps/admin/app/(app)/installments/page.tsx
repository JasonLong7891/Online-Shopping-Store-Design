import Link from "next/link";
import { db, q, installmentPlans, followUps, payments, customers, inArray, and, eq, gte, sql } from "@/lib/db";
import { rs, rsShort, today, monthStart, addDays } from "@store/core";
import type { PayMethod } from "@store/core/server";
import { Stat, cx } from "@store/ui";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Installments" };
type F = "overdue" | "week" | "active" | "completed";
type SP = Promise<{ f?: F; plan?: string; q?: string; ok?: string; err?: string }>;

async function owns(planId: number) {
  const scope = await getScope();
  const [p] = await db.select().from(installmentPlans).where(eq(installmentPlans.id, planId));
  if (!p || !scope.user.stores.some((st) => st.id === p.storeId)) throw new Error("Plan not found");
  return { ...scope, plan: p };
}
async function collect(f: FormData) {
  "use server";
  const planId = i(f, "planId");
  await run(`/installments?plan=${planId}&f=${s(f, "f")}`, "Payment saved", async () => {
    const { user, plan } = await owns(planId);
    await q.recordInstallmentPayment(planId, i(f, "amount"), s(f, "method") as PayMethod, user.id);
    await audit(user.id, "installment_payment", "plan", plan.planNumber, { amount: i(f, "amount") });
  });
}
async function followUp(f: FormData) {
  "use server";
  const planId = i(f, "planId");
  await run(`/installments?plan=${planId}&f=${s(f, "f")}`, "Follow-up logged", async () => {
    const { user } = await owns(planId);
    const kind = s(f, "kind") as "whatsapp" | "sms" | "call" | "note";
    await db.insert(followUps).values({ planId, kind, note: s(f, "note") || { whatsapp: "WhatsApp reminder sent", sms: "SMS reminder sent", call: "Called customer", note: "Note" }[kind], userId: user.id });
  });
}
async function remindSelected(f: FormData) {
  "use server";
  const ids = f.getAll("sel").map(Number).filter(Boolean);
  await run(`/installments?f=${s(f, "f") || "overdue"}`, `Reminders logged for ${ids.length} customers`, async () => {
    const { user } = await getScope();
    for (const id of ids) { await owns(id); await db.insert(followUps).values({ planId: id, kind: "whatsapp", note: "WhatsApp payment reminder sent (bulk)", userId: user.id }); }
  });
}

export default async function Installments({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const f: F = sp.f ?? "overdue";
  const { storeIds, user } = await getScope();
  const t = today();
  const idsSql = sql.join(storeIds.map((x) => sql`${x}`), sql`, `);
  const [list, counts, totals, collected, onTime] = await Promise.all([
    q.planSummaries({ storeIds, filter: f, q: sp.q, limit: 150 }),
    db.execute(sql`select
      count(*) filter (where p.status='active' and exists (select 1 from installment_schedule s where s.plan_id=p.id and s.due_date < ${t} and s.paid_amount < s.amount)) as overdue,
      count(*) filter (where p.status='active' and exists (select 1 from installment_schedule s where s.plan_id=p.id and s.paid_amount < s.amount and s.due_date between ${t} and ${addDays(t, 7)})) as week,
      count(*) filter (where p.status='active') as active, count(*) filter (where p.status='completed') as completed
      from installment_plans p where p.store_id in (${idsSql})`) as unknown as Promise<Record<string, string>[]>,
    db.execute(sql`select coalesce(sum(s.amount - s.paid_amount),0) as outstanding, coalesce(sum(s.amount - s.paid_amount) filter (where s.due_date < ${t}),0) as overdue
      from installment_schedule s join installment_plans p on p.id = s.plan_id where p.status='active' and p.store_id in (${idsSql})`) as unknown as Promise<Record<string, string>[]>,
    db.select({ v: sql<number>`coalesce(sum(${payments.amount}),0)`.mapWith(Number) }).from(payments).where(and(inArray(payments.storeId, storeIds), eq(payments.kind, "installment"), gte(payments.createdAt, new Date(monthStart(t))))),
    db.execute(sql`select count(*) filter (where s.paid_at::date <= s.due_date) as ok, count(*) as n from installment_schedule s join installment_plans p on p.id=s.plan_id
      where p.store_id in (${idsSql}) and s.due_date between ${addDays(t, -90)} and ${t}`) as unknown as Promise<Record<string, string>[]>,
  ]);
  const c = counts[0], tt = totals[0], ot = onTime[0];
  const selectedId = Number(sp.plan) || list[0]?.id;
  const sel = selectedId ? await q.planWithSchedule(selectedId) : null;
  const selOk = sel && user.stores.some((st) => st.id === sel.plan.storeId);
  const tabs: [F, string, string][] = [["overdue", `Overdue ${c.overdue}`, "bg-red-100 text-red-700"], ["week", `This week ${c.week}`, ""], ["active", `Active ${c.active}`, ""], ["completed", `Done ${c.completed}`, ""]];
  return (
    <>
      <PageHead title="Installments" sub="Plans, collections and overdue follow-up">
        <form className="flex gap-2"><input type="hidden" name="f" value={f} /><input name="q" defaultValue={sp.q} placeholder="Customer, phone or plan no." className="input w-60 py-2" /></form>
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-4 md:grid-cols-5">
        <Stat label="Active plans" value={c.active} note={`across ${storeIds.length} store${storeIds.length > 1 ? "s" : ""}`} />
        <Stat label="Outstanding" value={rsShort(Number(tt.outstanding))} note="to be collected" />
        <Stat label="Overdue" value={rsShort(Number(tt.overdue))} note={`${c.overdue} plans`} tone="bad" />
        <Stat label="Collected this month" value={rsShort(collected[0].v)} tone="ok" note="monthly installments" />
        <Stat label="Recovery rate" value={`${Math.round((Number(ot.ok) / (Number(ot.n) || 1)) * 1000) / 10}%`} note="paid on time, 90 days" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <form action={remindSelected} className="card overflow-hidden">
          <input type="hidden" name="f" value={f} />
          <div className="flex flex-wrap items-center gap-2 p-4">
            {tabs.map(([k, l, tone]) => <Link key={k} href={`/installments?f=${k}`} className={cx("rounded-full px-3.5 py-1.5 text-sm font-semibold", f === k ? (tone || "bg-ink text-white") : "bg-gray-100 text-ink-2")}>{l}</Link>)}
            <button className="btn-ghost ml-auto py-2">📲 Remind selected</button>
          </div>
          <div className="max-h-[640px] overflow-auto">
            <table className="w-full"><thead className="sticky top-0 bg-white"><tr><th className="th w-8" /><th className="th">Plan</th><th className="th">Customer</th><th className="th">Product</th><th className="th text-right">Monthly</th><th className="th">Status</th><th className="th text-right">Overdue</th></tr></thead>
              <tbody>{list.map((p) => (
                <tr key={p.id} className={cx("hover:bg-gray-50", p.id === selectedId && "bg-yellow-50/60")}>
                  <td className="td"><input type="checkbox" name="sel" value={p.id} className="size-4 accent-[var(--color-brand)]" /></td>
                  <td className="td font-bold"><Link href={`/installments?f=${f}&plan=${p.id}${sp.q ? `&q=${sp.q}` : ""}`}>{p.planNumber}</Link></td>
                  <td className="td"><Link href={`/installments?f=${f}&plan=${p.id}`}>{p.customer}</Link></td>
                  <td className="td max-w-[160px] truncate text-mut">{p.product}</td>
                  <td className="td text-right num">{rs(p.monthly)}</td>
                  <td className="td">{p.status === "completed" ? <span className="pill-ok">Completed</span> : p.missed ? <span className={p.missed >= 2 ? "pill-bad" : "pill-warn"}>{p.missed} missed</span> : p.nextDue && p.nextDue <= addDays(t, 1) ? <span className="pill-info">Due {p.nextDue === t ? "today" : "tomorrow"}</span> : <span className="pill-neutral">On track</span>}</td>
                  <td className={cx("td text-right font-bold num", p.missed >= 2 && "text-red-700")}>{p.overdue ? rs(p.overdue) : "—"}</td>
                </tr>))}
                {!list.length && <tr><td colSpan={7} className="td py-8 text-center text-mut">No plans here</td></tr>}</tbody></table>
          </div>
        </form>
        {sel && selOk ? <PlanPanel sel={sel} f={f} t={t} /> : <div className="card p-8 text-center text-mut">Select a plan</div>}
      </div>
    </>
  );
}

function PlanPanel({ sel, f, t }: { sel: NonNullable<Awaited<ReturnType<typeof q.planWithSchedule>>>; f: string; t: string }) {
  const { plan, customer, store, schedule, items, followUps: fu, paidTotal } = sel;
  const missed = schedule.filter((r) => r.dueDate < t && r.paidAmount < r.amount);
  const outstanding = schedule.reduce((a, r) => a + r.amount - r.paidAmount, 0);
  const initials = customer.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const maskCnic = (c: string | null) => c ? c.replace(/^(\d{5})-(\d{5})(\d{2})-(\d)$/, "$1-•••••$3-$4") : "no CNIC";
  const wa = `https://wa.me/92${customer.phone.slice(1)}?text=${encodeURIComponent(`Assalam o Alaikum ${customer.name}, your installment of ${rs(missed.reduce((a, r) => a + r.amount - r.paidAmount, 0) || plan.monthlyAmount)} for plan ${plan.planNumber} is due. Please pay at ${store.name} or online. Thank you, YourStore`)}`;
  return (
    <div className="card h-fit p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-red-100 font-bold text-red-700">{initials}</span>
        <div className="flex-1"><b className="text-lg">{customer.name}</b><div className="text-xs text-mut">CNIC {maskCnic(customer.cnic)} · {customer.phone} · {store.name}</div></div>
        {plan.status === "completed" ? <span className="pill-ok">Completed</span> : missed.length ? <span className="pill-bad">{missed.length} missed</span> : <span className="pill-ok">On track</span>}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
        {[["Product", items.map((x) => x.name).join(", ")], ["Down paid", `${rs(plan.downPayment)} (${Math.round(plan.downPayment / plan.cashPrice * 100)}%)`], ["Plan", `${plan.months} × ${rs(plan.monthlyAmount)}`],
          ["Paid so far", rs(paidTotal + plan.downPayment)], ["Balance", rs(outstanding)], ["Guarantor", `${plan.guarantorName ?? "—"} · ${plan.guarantorPhone ?? ""}`]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-gray-50 p-3"><div className="text-xs text-mut">{k}</div><b className="line-clamp-2 leading-tight">{v}</b></div>))}
      </div>
      <b className="mt-4 block text-sm">Schedule</b>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {schedule.map((r) => { const paid = r.paidAmount >= r.amount, late = !paid && r.dueDate < t; return (
          <span key={r.id} title={`${r.dueDate} · ${rs(r.amount)}${r.paidAmount && !paid ? ` · part paid ${rs(r.paidAmount)}` : ""}`} className={cx("grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-xs font-bold text-white", paid ? "bg-green-700" : late ? "bg-red-600" : "bg-gray-300")}>#{r.number}</span>); })}
      </div>
      <div className="mt-1.5 flex gap-4 text-xs"><span className="text-green-700">■ Paid</span><span className="text-red-600">■ Missed</span><span className="text-mut">■ Upcoming</span></div>
      <b className="mt-4 block text-sm">Follow-up history</b>
      <ul className="mt-1 divide-y divide-gray-100 text-sm">
        {fu.slice(0, 5).map(({ f: x, user }) => <li key={x.id} className="flex justify-between gap-3 py-1.5"><span>{{ whatsapp: "📲", sms: "✉️", call: "📞", note: "📝" }[x.kind]} {x.note}{user ? ` · ${user.split(" ")[0]}` : ""}</span><span className="whitespace-nowrap text-xs text-mut">{x.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></li>)}
        {!fu.length && <li className="py-1.5 text-mut">No follow-ups yet</li>}
      </ul>
      {plan.status === "active" && (
        <form action={collect} className="mt-4 flex flex-wrap items-end gap-2 rounded-xl bg-orange-50 p-3">
          <input type="hidden" name="planId" value={plan.id} /><input type="hidden" name="f" value={f} />
          <label><span className="label">Amount</span><input name="amount" type="number" min={1} max={outstanding} defaultValue={missed.reduce((a, r) => a + r.amount - r.paidAmount, 0) || plan.monthlyAmount} className="input w-32" /></label>
          <label><span className="label">Method</span><select name="method" className="input w-32"><option value="cash">Cash</option><option value="jazzcash">JazzCash</option><option value="easypaisa">Easypaisa</option><option value="raast">Raast</option><option value="card">Card</option><option value="bank_transfer">Bank</option></select></label>
          <button className="btn-pay flex-1">+ Payment</button>
        </form>
      )}
      <form action={followUp} className="mt-3 grid grid-cols-3 gap-2">
        <input type="hidden" name="planId" value={plan.id} /><input type="hidden" name="f" value={f} />
        <input name="note" placeholder="Note, e.g. promised to pay on 18 Dec" className="input col-span-3 py-2" />
        <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost">📲 WhatsApp</a>
        <button name="kind" value="call" className="btn-ghost">📞 Log call</button>
        <button name="kind" value="note" className="btn-ghost">📝 Save note</button>
      </form>
    </div>
  );
}
