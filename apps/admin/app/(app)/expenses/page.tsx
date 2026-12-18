import { db, expenses, recurringDues, duePayments, stores, users, inArray, and, eq, gte, desc, asc, sql } from "@/lib/db";
import { rs, rsShort, today, monthStart } from "@store/core";
import { Stat } from "@store/ui";
import { getScope, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Expenses" };
const CATS = ["Tea & refreshments", "Transport & delivery", "Cleaning", "Repairs", "Stationery & printing", "Packaging", "Fuel", "Marketing", "Misc"];

async function addExpense(f: FormData) {
  "use server";
  const { user, storeIds } = await getScope();
  const storeId = i(f, "storeId");
  await run("/expenses", "Expense saved", async () => {
    if (!storeIds.includes(storeId)) throw new Error("Pick one of your stores");
    if (i(f, "amount") <= 0) throw new Error("Enter an amount");
    const [e] = await db.insert(expenses).values({ storeId, date: s(f, "date") || today(), category: s(f, "category"), description: s(f, "description"), amount: i(f, "amount"), paidVia: s(f, "paidVia") === "bank_transfer" ? "bank_transfer" : "cash", createdBy: user.id }).returning();
    await audit(user.id, "create", "expense", e.id, { amount: e.amount, category: e.category });
  });
}
async function payDue(f: FormData) {
  "use server";
  const { user, storeIds } = await getScope(["owner", "manager"]);
  await run("/expenses", "Marked as paid", async () => {
    const [row] = await db.select({ p: duePayments, d: recurringDues }).from(duePayments).innerJoin(recurringDues, eq(recurringDues.id, duePayments.dueId)).where(eq(duePayments.id, i(f, "id")));
    if (!row || !storeIds.includes(row.d.storeId)) throw new Error("Not found");
    await db.update(duePayments).set({ paidAmount: row.p.amount, paidAt: today() }).where(eq(duePayments.id, row.p.id));
    await audit(user.id, "pay_due", "due", row.p.id, { item: row.d.item, amount: row.p.amount });
  });
}
async function addDue(f: FormData) {
  "use server";
  const { user, storeIds } = await getScope(["owner", "manager"]);
  await run("/expenses", "Monthly item added", async () => {
    if (!storeIds.includes(i(f, "storeId"))) throw new Error("Pick one of your stores");
    const cat = s(f, "category") as "rent" | "bills" | "salaries" | "services";
    const [d] = await db.insert(recurringDues).values({ storeId: i(f, "storeId"), item: s(f, "item"), category: cat, payee: s(f, "payee"), amount: i(f, "amount"), dueDay: Math.min(28, Math.max(1, i(f, "dueDay"))) }).returning();
    await audit(user.id, "create", "recurring_due", d.id, { item: d.item });
  });
}

export default async function Expenses({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { user, storeIds } = await getScope();
  const month = monthStart(today());
  // Make sure this month's bills exist for every active monthly item
  await db.execute(sql`insert into due_payments (due_id, month, amount) select id, ${month}::date, amount from recurring_dues where is_active and store_id in (${sql.join(storeIds.map((x) => sql`${x}`), sql`, `)}) on conflict do nothing`);
  const [list, byCat, dues] = await Promise.all([
    db.select({ e: expenses, store: stores.name, by: users.name }).from(expenses).innerJoin(stores, eq(stores.id, expenses.storeId)).leftJoin(users, eq(users.id, expenses.createdBy))
      .where(and(inArray(expenses.storeId, storeIds), gte(expenses.date, month))).orderBy(desc(expenses.date), desc(expenses.id)).limit(80),
    db.select({ category: expenses.category, total: sql<number>`sum(${expenses.amount})`.mapWith(Number) }).from(expenses).where(and(inArray(expenses.storeId, storeIds), gte(expenses.date, month))).groupBy(expenses.category).orderBy(desc(sql`2`)),
    db.select({ p: duePayments, d: recurringDues, store: stores.name }).from(duePayments).innerJoin(recurringDues, eq(recurringDues.id, duePayments.dueId)).innerJoin(stores, eq(stores.id, recurringDues.storeId))
      .where(and(inArray(recurringDues.storeId, storeIds), eq(duePayments.month, month))).orderBy(asc(recurringDues.dueDay), asc(stores.id)),
  ]);
  const t = today();
  const daily = byCat.reduce((a, b) => a + b.total, 0);
  const duesTotal = dues.reduce((a, b) => a + b.p.amount, 0), duesPaid = dues.reduce((a, b) => a + b.p.paidAmount, 0);
  const late = dues.filter((x) => x.p.paidAmount < x.p.amount && `${month.slice(0, 8)}${String(x.d.dueDay).padStart(2, "0")}` < t);
  const mgr = user.role !== "cashier";
  return (
    <>
      <PageHead title="Expenses" sub={`Day-to-day spending and monthly bills for ${new Date(month).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`} />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Daily expenses this month" value={rsShort(daily)} note={`${list.length} entries`} />
        <Stat label="Monthly bills & salaries" value={rsShort(duesTotal)} note={`${dues.length} items`} />
        <Stat label="Paid so far" value={rsShort(duesPaid)} tone="ok" note={`${Math.round((duesPaid / (duesTotal || 1)) * 100)}% of monthly items`} />
        <Stat label="Past due date" value={rsShort(late.reduce((a, b) => a + b.p.amount - b.p.paidAmount, 0))} tone={late.length ? "bad" : "ok"} note={late.length ? `${late.length} unpaid: ${late.map((x) => x.d.item).slice(0, 2).join(", ")}` : "nothing late"} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <div className="card overflow-x-auto">
          <div className="flex items-center justify-between p-4"><b>Monthly bills, rent and salaries</b><span className="text-xs text-mut">due day shown</span></div>
          <table className="w-full"><thead><tr><th className="th">Item</th><th className="th">Store</th><th className="th">Payee</th><th className="th">Due</th><th className="th text-right">Amount</th><th className="th">Status</th></tr></thead>
            <tbody>{dues.map(({ p, d, store }) => {
              const dueDate = `${month.slice(0, 8)}${String(d.dueDay).padStart(2, "0")}`;
              const paid = p.paidAmount >= p.amount;
              return (
                <tr key={p.id}><td className="td font-semibold">{d.item}<div className="text-xs font-normal capitalize text-mut">{d.category}</div></td><td className="td">{store}</td><td className="td text-mut">{d.payee}</td>
                  <td className="td">{new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td><td className="td text-right num">{rs(p.amount)}</td>
                  <td className="td">{paid ? <span className="pill-ok">✓ Paid {p.paidAt ? new Date(p.paidAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""}</span>
                    : mgr ? <form action={payDue} className="flex items-center gap-2"><input type="hidden" name="id" value={p.id} /><span className={dueDate < t ? "pill-bad" : "pill-warn"}>{dueDate < t ? "Late" : "Upcoming"}</span><button className="text-xs font-semibold text-brand-ink">Mark paid</button></form>
                    : <span className={dueDate < t ? "pill-bad" : "pill-warn"}>{dueDate < t ? "Late" : "Upcoming"}</span>}</td></tr>);
            })}</tbody></table>
        </div>
        <div className="space-y-5">
          <form action={addExpense} className="card grid gap-3 p-5 sm:grid-cols-2">
            <b className="sm:col-span-2">Add a daily expense</b>
            <label><span className="label">Store</span><select name="storeId" className="input">{user.stores.filter((x) => storeIds.includes(x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label><span className="label">Date</span><input type="date" name="date" defaultValue={t} className="input" /></label>
            <label><span className="label">Category</span><select name="category" className="input">{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="label">Amount (Rs)</span><input name="amount" type="number" min={1} required className="input" /></label>
            <label className="sm:col-span-2"><span className="label">Note</span><input name="description" className="input" placeholder="e.g. Rickshaw for AC delivery" /></label>
            <label><span className="label">Paid via</span><select name="paidVia" className="input"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option></select></label>
            <button className="btn-primary self-end">Save expense</button>
          </form>
          <div className="card p-5">
            <b>This month by category</b>
            <ul className="mt-3 space-y-2 text-sm">{byCat.map((c) => (
              <li key={c.category}><div className="flex justify-between"><span>{c.category}</span><b className="num">{rs(c.total)}</b></div>
                <div className="mt-1 h-1.5 rounded-full bg-gray-100"><div className="h-full rounded-full bg-brand" style={{ width: `${(c.total / (byCat[0]?.total || 1)) * 100}%` }} /></div></li>))}</ul>
          </div>
        </div>
      </div>

      <div className="card mt-5 overflow-x-auto">
        <div className="p-4"><b>Daily expenses this month</b></div>
        <table className="w-full"><thead><tr><th className="th">Date</th><th className="th">Store</th><th className="th">Category</th><th className="th">Note</th><th className="th">Paid via</th><th className="th">By</th><th className="th text-right">Amount</th></tr></thead>
          <tbody>{list.map(({ e, store, by }) => <tr key={e.id}><td className="td">{new Date(e.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td><td className="td">{store}</td><td className="td">{e.category}</td><td className="td text-mut">{e.description}</td><td className="td">{e.paidVia === "cash" ? "Cash" : "Bank"}</td><td className="td text-mut">{by}</td><td className="td text-right font-semibold num">{rs(e.amount)}</td></tr>)}</tbody></table>
      </div>

      {mgr && (
        <form action={addDue} className="card mt-5 grid items-end gap-3 p-5 md:grid-cols-7">
          <b className="md:col-span-7">Add a monthly item (rent, bill, salary, service)</b>
          <label className="md:col-span-2"><span className="label">Item</span><input name="item" required className="input" placeholder="Salary: new salesman" /></label>
          <label><span className="label">Type</span><select name="category" className="input"><option value="salaries">Salary</option><option value="bills">Bill</option><option value="rent">Rent</option><option value="services">Service</option></select></label>
          <label><span className="label">Store</span><select name="storeId" className="input">{user.stores.filter((x) => storeIds.includes(x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label><span className="label">Amount</span><input name="amount" type="number" required className="input" /></label>
          <label><span className="label">Due day</span><input name="dueDay" type="number" min={1} max={28} defaultValue={1} className="input" /></label>
          <button className="btn-primary">Add</button>
          <input type="hidden" name="payee" value="" />
        </form>
      )}
    </>
  );
}
