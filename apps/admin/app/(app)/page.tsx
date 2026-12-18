import Link from "next/link";
import { rsShort, rs, pct } from "@store/core";
import { getScope } from "@/lib/session";
import * as R from "@/lib/reports";
import { StoreLines, Spark } from "@/components/charts";
import { seriesColor } from "@/lib/colors";
import { PageHead } from "@/components/page-head";

export const dynamic = "force-dynamic";

function Delta({ now, before, label }: { now: number; before: number; label: string }) {
  if (!before) return <span className="pill-info">new</span>;
  const d = (now - before) / before;
  return <span className={d >= 0 ? "pill-ok" : "pill-bad"}>{d >= 0 ? "▲" : "▼"} {Math.abs(Math.round(d * 100))}% {label}</span>;
}

export default async function Overview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { user, storeIds, store, label } = await getScope();
  const sp = await searchParams;
  const allStores = user.stores;
  const [k, daily, table, att] = await Promise.all([R.kpis(storeIds), R.dailySalesByStore(storeIds, 30), R.storeTable(storeIds), R.attention(storeIds)]);
  const colorIdx = (id: number) => allStores.findIndex((s) => s.id === id);
  const chartStores = table.map((s) => ({ key: `s${s.id}`, name: s.name, colorIndex: colorIdx(s.id) }));
  const byDay = new Map<string, Record<string, number | string>>();
  for (const r of daily) { const row = byDay.get(r.d) ?? { d: r.d }; row[`s${r.storeId}`] = r.total; byDay.set(r.d, row); }
  const now = new Date();
  const hour = Number(now.toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Karachi" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const weekday = now.toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Karachi" });
  const items = [
    ...att.cams.slice(0, 2).map((c) => ({ icon: "📹", tone: "bg-red-50", title: `Camera offline: ${c.store}, ${c.name}`, note: "Box reconnecting. Check power and internet at the store.", href: "/cameras", cta: "View" })),
    ...(att.missed.plans ? [{ icon: "◷", tone: "bg-red-50", title: `${att.missed.plans} customers missed 2+ installments`, note: `${rs(att.missed.amount)} overdue · send reminders`, href: "/installments?f=overdue", cta: "Remind" }] : []),
    ...att.low.slice(0, 2).map((l) => ({ icon: "▦", tone: "bg-amber-50", title: `${l.name}: ${l.qty} left at ${l.store}`, note: l.donor ? `${l.donor.split(":")[0]} has ${l.donor.split(":")[1]} → transfer some?` : "Reorder from vendor", href: l.donor ? "/transfers" : "/stock?f=reorder", cta: l.donor ? "Transfer" : "Reorder" })),
    ...(att.dues.n ? [{ icon: "▤", tone: "bg-amber-50", title: `${att.dues.n} monthly bills past due date`, note: `${rs(att.dues.amount)} unpaid (rent, bills, salaries)`, href: "/expenses", cta: "Pay" }] : []),
    { icon: "🧾", tone: att.fbr.failed ? "bg-red-50" : "bg-green-50", title: att.fbr.failed ? `FBR: ${att.fbr.failed} invoices failed to sync` : "FBR sync healthy", note: `${att.fbr.today} invoices today · ${att.fbr.failed} failed · ${att.fbr.pending} waiting`, href: "/sales?fbr=1", cta: "Details" },
  ];
  return (
    <>
      <PageHead title={`${greet}, ${user.name.split(" ")[0]}`} sub={`${now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })} · ${store ? store.name : `all ${allStores.length} stores`}`} />
      {sp.denied && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-800">Your role cannot open that page. Ask the owner if you need access.</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Sales today" value={rsShort(k.today)}><Delta now={k.today} before={k.lastWeekDay} label={`vs last ${weekday}`} /></Kpi>
        <Kpi label="Month to date" value={rsShort(k.mtd)}><Delta now={k.mtd} before={k.lastMtd} label="vs last month" /></Kpi>
        <Kpi label="Gross margin" value={pct(k.margin)}><span className="text-xs font-semibold text-mut">this month</span></Kpi>
        <Kpi label="Installments due today" value={rsShort(k.dueToday)}><span className="text-xs font-semibold text-mut">{k.dueTodayCustomers} customers</span></Kpi>
        <Kpi label="Overdue" value={rsShort(k.overdue)}><Link href="/installments?f=overdue" className="pill-bad">{k.overduePlans} plans · act now</Link></Kpi>
        <Kpi label="Stock to reorder" value={`${k.reorder} item${k.reorder === 1 ? "" : "s"}`}><Link href="/stock?f=reorder" className="pill-warn">across {k.reorderStores} store{k.reorderStores === 1 ? "" : "s"}</Link></Kpi>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_400px]">
        <div className="card p-5">
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <b>Sales by store</b><span className="text-sm text-mut">last 30 days</span>
            <div className="ml-auto flex flex-wrap gap-3 text-xs font-semibold">{chartStores.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: seriesColor(s.colorIndex) }} />{s.name}</span>)}</div>
          </div>
          <StoreLines data={[...byDay.values()]} stores={chartStores} />
        </div>
        <div className="card p-5">
          <div className="mb-2 flex items-center justify-between"><b>Needs your attention</b><span className="pill-bad">{items.length - 1} new</span></div>
          <ul className="divide-y divide-gray-100">
            {items.map((i, n) => (
              <li key={n} className="flex items-center gap-3 py-3">
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${i.tone}`}>{i.icon}</span>
                <div className="min-w-0 flex-1"><b className="block text-sm leading-tight">{i.title}</b><span className="text-xs text-mut">{i.note}</span></div>
                <Link href={i.href} className="text-sm font-semibold text-brand-ink">{i.cta}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card mt-5 overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead><tr><th className="th">Store</th><th className="th text-right">Today</th><th className="th text-right">Month to date</th><th className="th">Trend (14 days)</th><th className="th">vs last month</th><th className="th text-right">Low stock</th><th className="th text-right">Overdue plans</th><th className="th">Cameras</th><th className="th">FBR</th></tr></thead>
          <tbody>
            {table.map((s) => {
              const ci = colorIdx(s.id);
              const trend = daily.filter((d) => d.storeId === s.id).slice(-14).map((d) => d.total);
              return (
                <tr key={s.id}>
                  <td className="td font-bold"><span className="mr-2 inline-block size-2.5 rounded-full" style={{ background: seriesColor(ci) }} />{s.name}</td>
                  <td className="td text-right num">{rsShort(s.today)}</td>
                  <td className="td text-right font-bold num">{rsShort(s.mtd)}</td>
                  <td className="td"><Spark values={trend} colorIndex={ci} /></td>
                  <td className="td"><Delta now={s.mtd} before={s.lastMtd} label="" /></td>
                  <td className="td text-right num">{s.lowStock}</td>
                  <td className="td text-right num">{s.overduePlans}</td>
                  <td className="td"><span className={s.camsOnline === s.cams ? "pill-ok" : "pill-warn"}>● {s.camsOnline}/{s.cams} live</span></td>
                  <td className="td">{s.fbrUnsynced ? <span className="pill-warn">{s.fbrUnsynced} waiting</span> : <span className="pill-ok">✓ synced</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {user.role === "owner" && <Link href="/stores" className="block border-t border-line px-4 py-3 text-sm text-mut hover:text-brand-ink">+ Add a new store: name, address, manager, FBR POS ID and camera box. It needs no code changes.</Link>}
      </div>
    </>
  );
}

function Kpi({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return <div className="card p-4"><div className="text-xs font-semibold text-mut">{label}</div><div className="mt-1 text-[26px] font-extrabold tracking-tight num">{value}</div><div className="mt-1">{children}</div></div>;
}
