import Link from "next/link";
import { rs, rsShort, today, monthStart, addMonths, addDays, pct } from "@store/core";
import { ProductImage, Stat, StatusPill } from "@store/ui";
import { getScope } from "@/lib/session";
import * as R from "@/lib/reports";
import { PageHead } from "@/components/page-head";

export const metadata = { title: "Profit & Loss" };
const PERIODS = { month: "This month", last: "Last month", q: "Last 3 months", year: "This year" } as const;

export default async function Reports({ searchParams }: { searchParams: Promise<{ p?: keyof typeof PERIODS }> }) {
  const sp = await searchParams;
  const p = sp.p && sp.p in PERIODS ? sp.p : "month";
  const t = today(), ms = monthStart(t);
  const [from, to] = p === "last" ? [addMonths(ms, -1), addDays(ms, -1)] : p === "q" ? [addMonths(ms, -2), t] : p === "year" ? [`${t.slice(0, 4)}-01-01`, t] : [ms, t];
  const { storeIds } = await getScope(["owner", "manager"]);
  const [pl, moves] = await Promise.all([R.profitAndLoss(storeIds, from, to), R.productMovement(storeIds, 30)]);
  const sorted = [...moves].sort((a, b) => b.sold - a.sold);
  const fastCut = sorted[Math.floor(sorted.length * 0.25)]?.sold ?? 0;
  const tag = (m: (typeof moves)[number]) => m.sold >= Math.max(fastCut, 1) ? "fast" : m.sold <= 1 ? "slow" : "normal";
  const fast = sorted.filter((m) => tag(m) === "fast");
  const slow = sorted.filter((m) => tag(m) === "slow").sort((a, b) => b.stock - a.stock);
  const Line = ({ k, v, bold, neg, indent }: { k: string; v: number; bold?: boolean; neg?: boolean; indent?: boolean }) => (
    <div className={`flex justify-between py-1.5 ${bold ? "border-t border-line pt-2.5 font-bold" : ""} ${indent ? "pl-4 text-mut" : ""}`}><span>{k}</span><span className={`num ${v < 0 ? "text-red-700" : ""}`}>{neg ? `(${rs(v)})` : rs(v)}</span></div>
  );
  return (
    <>
      <PageHead title="Profit & Loss" sub={`${new Date(from).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} to ${new Date(to).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}>
        {Object.entries(PERIODS).map(([k, l]) => <Link key={k} href={`/reports?p=${k}`} className={p === k ? "btn-dark py-2" : "btn-ghost py-2"}>{l}</Link>)}
      </PageHead>
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Revenue" value={rsShort(pl.revenue)} note={`sales tax inside: ${rsShort(pl.taxIncluded)}`} />
        <Stat label="Gross profit" value={rsShort(pl.gross)} note={`${pct(pl.revenue ? pl.gross / pl.revenue : 0)} margin`} tone="ok" />
        <Stat label="Expenses" value={rsShort(pl.opex)} note="daily + monthly items" />
        <Stat label="Net profit" value={rsShort(pl.net)} note={pl.net >= 0 ? "profit" : "loss"} tone={pl.net >= 0 ? "ok" : "bad"} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[420px_1fr]">
        <div className="card p-5 text-sm">
          <b className="text-base">Statement</b>
          <div className="mt-3">
            <Line k="Sales (after discounts)" v={pl.revenue} />
            <Line k="Cost of goods sold" v={pl.cogs} neg />
            <Line k="Refunds on returns" v={pl.returns} neg />
            <Line k="Gross profit" v={pl.gross} bold />
            <Line k="Installment service charges" v={pl.serviceCharges} />
            <div className="pt-2 font-semibold">Monthly items</div>
            {pl.monthly.map((e) => <Line key={e.category} k={e.category[0].toUpperCase() + e.category.slice(1)} v={e.amount} neg indent />)}
            <div className="pt-2 font-semibold">Daily expenses</div>
            {pl.expenses.map((e) => <Line key={e.category} k={e.category} v={e.amount} neg indent />)}
            <Line k="Net profit" v={pl.net} bold />
          </div>
          <p className="mt-3 text-xs text-mut">Prices include 18% sales tax, which is shown on the cards above but not taken out here. Service charges count in the month the plan was opened. For a month still in progress, rent, bills and salaries are counted for the days so far.</p>
        </div>
        <div className="min-w-0 space-y-5">
          <Movers title="▲ Selling fast (last 30 days)" sub="Keep these in stock" rows={fast.slice(0, 8)} tag={tag} />
          <Movers title="▼ Selling slowly (last 30 days)" sub="Consider a discount, a bundle or moving stock to a busier store" rows={slow.slice(0, 8)} tag={tag} />
        </div>
      </div>
    </>
  );
}

function Movers({ title, sub, rows, tag }: { title: string; sub: string; rows: Awaited<ReturnType<typeof R.productMovement>>; tag: (m: Awaited<ReturnType<typeof R.productMovement>>[number]) => string }) {
  return (
    <div className="card overflow-x-auto">
      <div className="p-4"><b>{title}</b><p className="text-xs text-mut">{sub}</p></div>
      <table className="w-full"><thead><tr><th className="th">Product</th><th className="th text-right">Sold</th><th className="th text-right">Revenue</th><th className="th text-right">Profit</th><th className="th text-right">In stock</th><th className="th">Last sold</th><th className="th" /></tr></thead>
        <tbody>{rows.map((m) => <tr key={m.id}><td className="td"><div className="flex items-center gap-2.5"><ProductImage sku={m.sku} image={m.image} name={m.name} className="size-9 shrink-0" imgClassName="p-0.5" fallbackSize="text-base" />{m.name}</div></td><td className="td text-right font-bold num">{m.sold}</td><td className="td text-right num">{rsShort(m.revenue)}</td><td className="td text-right num">{rsShort(m.profit)}</td><td className="td text-right num">{m.stock}</td><td className="td text-mut">{m.lastSold ? new Date(m.lastSold).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "never"}</td><td className="td"><StatusPill status={tag(m)} /></td></tr>)}
          {!rows.length && <tr><td colSpan={7} className="td py-6 text-center text-mut">None</td></tr>}</tbody></table>
    </div>
  );
}
