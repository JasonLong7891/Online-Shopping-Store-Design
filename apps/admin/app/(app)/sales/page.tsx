import Link from "next/link";
import { db, q, sales, stores, customers, users, inArray, and, ne, desc, eq } from "@/lib/db";
import { rs, rsShort, today, monthStart } from "@store/core";
import { Stat, StatusPill } from "@store/ui";
import { getScope, audit } from "@/lib/session";
import * as R from "@/lib/reports";
import { SalesBars } from "@/components/charts";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run } from "@/lib/form";

export const metadata = { title: "Sales" };
type SP = Promise<{ g?: string; fbr?: string; ok?: string; err?: string }>;

async function retryFbr() {
  "use server";
  const { user } = await getScope(["owner", "manager"]);
  await run("/sales?fbr=1", "Sent waiting invoices to FBR again", async () => { const n = await q.retryPendingFbr(200); await audit(user.id, "fbr_retry", "sales", undefined, { n }); });
}

export default async function Sales({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const grain = sp.g === "month" || sp.g === "year" ? sp.g : "day";
  const { user, storeIds } = await getScope();
  const [series, mix, recent] = await Promise.all([
    R.salesSeries(storeIds, grain), R.paymentMix(storeIds, monthStart(today())),
    db.select({ s: sales, store: stores.name, cust: customers.name, by: users.name }).from(sales).innerJoin(stores, eq(stores.id, sales.storeId))
      .leftJoin(customers, eq(customers.id, sales.customerId)).leftJoin(users, eq(users.id, sales.createdBy))
      .where(sp.fbr ? and(inArray(sales.storeId, storeIds), ne(sales.fbrStatus, "synced")) : inArray(sales.storeId, storeIds)).orderBy(desc(sales.createdAt)).limit(50),
  ]);
  const cur = series.at(-1), prev = series.at(-2);
  const sum = series.reduce((a, b) => a + b.total, 0), inv = series.reduce((a, b) => a + b.invoices, 0);
  const instShare = sum ? series.reduce((a, b) => a + b.installment, 0) / sum : 0;
  const mixTotal = mix.reduce((a, b) => a + Math.max(0, b.amount), 0);
  const label = { day: "Day to day (last 30 days)", month: "Month to month (last 12 months)", year: "Year to year" }[grain];
  return (
    <>
      <PageHead title="Sales" sub={label}>
        {(["day", "month", "year"] as const).map((g) => <Link key={g} href={`/sales?g=${g}`} className={grain === g ? "btn-dark py-2" : "btn-ghost py-2"}>{g === "day" ? "Daily" : g === "month" ? "Monthly" : "Yearly"}</Link>)}
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label={grain === "day" ? "Today" : grain === "month" ? "This month" : "This year"} value={rsShort(cur?.total ?? 0)} note={prev ? `${rsShort(prev.total)} ${grain === "day" ? "yesterday" : grain === "month" ? "last month" : "last year"}` : undefined} />
        <Stat label="Total in view" value={rsShort(sum)} note={`${inv} invoices`} />
        <Stat label="Average invoice" value={rsShort(inv ? sum / inv : 0)} />
        <Stat label="Sold on installments" value={`${Math.round(instShare * 100)}%`} note="share of sales value" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="card p-5"><b>Sales by {grain}</b><SalesBars data={series} grain={grain} /></div>
        <div className="card p-5">
          <b>How customers paid this month</b>
          <ul className="mt-3 space-y-3 text-sm">{mix.filter((m) => m.amount > 0).map((m) => (
            <li key={m.method}><div className="flex justify-between"><span className="capitalize">{m.method.replace("_", " ")}</span><b className="num">{rs(m.amount)}</b></div>
              <div className="mt-1 h-1.5 rounded-full bg-gray-100"><div className="h-full rounded-full bg-brand" style={{ width: `${(m.amount / (mixTotal || 1)) * 100}%` }} /></div></li>))}</ul>
          <p className="mt-3 text-xs text-mut">Includes down payments and installment collections.</p>
        </div>
      </div>
      <div className="card mt-5 overflow-x-auto">
        <div className="flex flex-wrap items-center gap-3 p-4"><b>{sp.fbr ? "Invoices waiting for FBR" : "Latest invoices"}</b>
          <Link href={sp.fbr ? "/sales" : "/sales?fbr=1"} className="text-sm font-semibold text-brand-ink">{sp.fbr ? "Show all" : "Show FBR waiting/failed"}</Link>
          {sp.fbr && user.role !== "cashier" && <form action={retryFbr} className="ml-auto"><button className="btn-dark py-2">↻ Retry FBR sync</button></form>}</div>
        <table className="w-full min-w-[900px]"><thead><tr><th className="th">Invoice</th><th className="th">Date</th><th className="th">Store</th><th className="th">Customer</th><th className="th">Channel</th><th className="th">Type</th><th className="th text-right">Total</th><th className="th">FBR</th><th className="th" /></tr></thead>
          <tbody>{recent.map(({ s, store, cust, by }) => (
            <tr key={s.id}><td className="td font-mono text-xs">{s.invoiceNumber}</td><td className="td">{s.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}</td><td className="td">{store}</td><td className="td">{cust ?? <span className="text-mut">Walk-in</span>}</td>
              <td className="td">{s.channel === "online" ? <span className="pill-info">Online</span> : <span className="pill-neutral">POS · {by?.split(" ")[0]}</span>}</td>
              <td className="td">{s.mode === "installment" ? <span className="pill-pay">Installment</span> : "Full"}</td><td className="td text-right font-semibold num">{rs(s.total)}</td>
              <td className="td" title={s.fbrLastError ?? s.fbrInvoiceNumber ?? ""}><StatusPill status={s.fbrStatus} /></td><td className="td"><Link href={`/receipt/${s.invoiceNumber}`} className="text-brand-ink">Receipt</Link></td></tr>))}
            {!recent.length && <tr><td colSpan={9} className="td py-8 text-center text-mut">Nothing here. All invoices reached FBR.</td></tr>}</tbody></table>
      </div>
    </>
  );
}
