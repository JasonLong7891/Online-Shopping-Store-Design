import "server-only";
import { db, sql } from "@/lib/db";

/** Reporting queries. Dates are bucketed in Pakistan time so "today" matches the shop floor. */
const TZ = sql.raw(`'Asia/Karachi'`);
const day = (col: string) => sql.raw(`(${col} at time zone 'Asia/Karachi')::date`);
const TODAY = sql`(now() at time zone ${TZ})::date`;
const ids = (storeIds: number[]) => sql`(${sql.join(storeIds.map((i) => sql`${i}`), sql`, `)})`;

async function rows<T>(q: ReturnType<typeof sql>) { return (await db.execute(q)) as unknown as T[]; }
async function one<T>(q: ReturnType<typeof sql>) { return (await rows<T>(q))[0]; }
const n = (v: unknown) => Number(v ?? 0);

export async function kpis(storeIds: number[]) {
  const r = await one<Record<string, string>>(sql`
    select
      coalesce(sum(total) filter (where ${day("created_at")} = ${TODAY}), 0) as today,
      coalesce(sum(total) filter (where ${day("created_at")} = ${TODAY} - 7), 0) as last_week_day,
      coalesce(sum(total) filter (where ${day("created_at")} >= date_trunc('month', ${TODAY})), 0) as mtd,
      coalesce(sum(total) filter (where ${day("created_at")} >= date_trunc('month', ${TODAY}) - interval '1 month' and ${day("created_at")} <= ${TODAY} - interval '1 month'), 0) as last_mtd
    from sales where store_id in ${ids(storeIds)} and status = 'paid'`);
  const m = await one<Record<string, string>>(sql`
    select coalesce(sum(si.unit_price * si.qty), 0) as rev, coalesce(sum(si.unit_cost * si.qty), 0) as cost
    from sale_items si join sales s on s.id = si.sale_id
    where s.store_id in ${ids(storeIds)} and s.status = 'paid' and ${day("s.created_at")} >= date_trunc('month', ${TODAY})`);
  const inst = await one<Record<string, string>>(sql`
    select coalesce(sum(sc.amount - sc.paid_amount) filter (where sc.due_date = ${TODAY}), 0) as due_today,
      count(distinct p.customer_id) filter (where sc.due_date = ${TODAY} and sc.paid_amount < sc.amount) as due_today_customers,
      coalesce(sum(sc.amount - sc.paid_amount) filter (where sc.due_date < ${TODAY}), 0) as overdue,
      count(distinct p.id) filter (where sc.due_date < ${TODAY} and sc.paid_amount < sc.amount) as overdue_plans
    from installment_schedule sc join installment_plans p on p.id = sc.plan_id
    where p.store_id in ${ids(storeIds)} and p.status = 'active'`);
  const st = await one<Record<string, string>>(sql`
    select count(*) as reorder, count(distinct ss.store_id) as stores from store_stock ss join products p on p.id = ss.product_id
    where ss.store_id in ${ids(storeIds)} and p.is_active and ss.qty <= p.reorder_level`);
  const rev = n(m.rev);
  return {
    today: n(r.today), lastWeekDay: n(r.last_week_day), mtd: n(r.mtd), lastMtd: n(r.last_mtd),
    margin: rev ? (rev - n(m.cost)) / rev : 0,
    dueToday: n(inst.due_today), dueTodayCustomers: n(inst.due_today_customers), overdue: n(inst.overdue), overduePlans: n(inst.overdue_plans),
    reorder: n(st.reorder), reorderStores: n(st.stores),
  };
}

/** Daily sales per store for the last N days (zero-filled). */
export async function dailySalesByStore(storeIds: number[], days = 30) {
  const r = await rows<{ d: string; store_id: number; total: string }>(sql`
    select g.d::text as d, s.id as store_id, coalesce(sum(x.total), 0) as total
    from generate_series(${TODAY} - ${days - 1}::int, ${TODAY}, interval '1 day') g(d)
    cross join stores s
    left join sales x on x.store_id = s.id and x.status = 'paid' and ${day("x.created_at")} = g.d::date
    where s.id in ${ids(storeIds)}
    group by g.d, s.id order by g.d`);
  return r.map((x) => ({ d: x.d.slice(0, 10), storeId: n(x.store_id), total: n(x.total) }));
}

export async function storeTable(storeIds: number[]) {
  return (await rows<Record<string, string>>(sql`
    select s.id, s.name, s.code,
      (select coalesce(sum(total),0) from sales x where x.store_id = s.id and x.status='paid' and ${day("x.created_at")} = ${TODAY}) as today,
      (select coalesce(sum(total),0) from sales x where x.store_id = s.id and x.status='paid' and ${day("x.created_at")} >= date_trunc('month', ${TODAY})) as mtd,
      (select coalesce(sum(total),0) from sales x where x.store_id = s.id and x.status='paid' and ${day("x.created_at")} >= date_trunc('month', ${TODAY}) - interval '1 month' and ${day("x.created_at")} <= ${TODAY} - interval '1 month') as last_mtd,
      (select count(*) from store_stock ss join products p on p.id = ss.product_id where ss.store_id = s.id and ss.qty <= p.reorder_level) as low_stock,
      (select count(distinct p.id) from installment_plans p join installment_schedule sc on sc.plan_id = p.id where p.store_id = s.id and p.status='active' and sc.due_date < ${TODAY} and sc.paid_amount < sc.amount) as overdue_plans,
      (select count(*) filter (where is_online) from cameras c where c.store_id = s.id) as cams_online,
      (select count(*) from cameras c where c.store_id = s.id) as cams,
      (select count(*) from sales x where x.store_id = s.id and x.fbr_status <> 'synced') as fbr_unsynced
    from stores s where s.id in ${ids(storeIds)} order by s.id`)).map((r) => ({
    id: n(r.id), name: r.name, code: r.code, today: n(r.today), mtd: n(r.mtd), lastMtd: n(r.last_mtd), lowStock: n(r.low_stock),
    overduePlans: n(r.overdue_plans), camsOnline: n(r.cams_online), cams: n(r.cams), fbrUnsynced: n(r.fbr_unsynced),
  }));
}

/** Sales totals grouped by day, month or year. */
export async function salesSeries(storeIds: number[], grain: "day" | "month" | "year") {
  const span = grain === "day" ? sql`${TODAY} - 29` : grain === "month" ? sql`date_trunc('month', ${TODAY}) - interval '11 months'` : sql`date_trunc('year', ${TODAY}) - interval '4 years'`;
  const g = sql.raw(`'${grain}'`);
  return (await rows<Record<string, string>>(sql`
    select date_trunc(${g}, ${day("s.created_at")})::date::text as period,
      count(*) as invoices, sum(s.total) as total,
      sum(s.total) filter (where s.mode = 'full') as full_pay, sum(s.total) filter (where s.mode = 'installment') as installment,
      sum(s.total) filter (where s.channel = 'online') as online
    from sales s where s.store_id in ${ids(storeIds)} and s.status = 'paid' and ${day("s.created_at")} >= ${span}
    group by 1 order by 1`)).map((r) => ({ period: r.period, invoices: n(r.invoices), total: n(r.total), full: n(r.full_pay), installment: n(r.installment), online: n(r.online) }));
}

export async function paymentMix(storeIds: number[], from: string) {
  return (await rows<Record<string, string>>(sql`
    select method, sum(amount) as amount from payments where store_id in ${ids(storeIds)} and ${day("created_at")} >= ${from}::date group by method order by 2 desc`))
    .map((r) => ({ method: r.method, amount: n(r.amount) }));
}

/** Profit and loss for a date range, plus product movement (fast / slow). */
export async function profitAndLoss(storeIds: number[], from: string, to: string) {
  const s = await one<Record<string, string>>(sql`
    select coalesce(sum(si.unit_price*si.qty),0) as revenue, coalesce(sum(si.unit_cost*si.qty),0) as cogs
    from sale_items si join sales s on s.id = si.sale_id
    where s.store_id in ${ids(storeIds)} and s.status='paid' and ${day("s.created_at")} between ${from}::date and ${to}::date`);
  const disc = await one<Record<string, string>>(sql`select coalesce(sum(discount),0) as d, coalesce(sum(tax_included),0) as tax from sales s where s.store_id in ${ids(storeIds)} and s.status='paid' and ${day("s.created_at")} between ${from}::date and ${to}::date`);
  const svc = await one<Record<string, string>>(sql`select coalesce(sum(service_charge),0) as v from installment_plans where store_id in ${ids(storeIds)} and ${day("created_at")} between ${from}::date and ${to}::date`);
  const exp = await rows<Record<string, string>>(sql`select category, sum(amount) as amount from expenses where store_id in ${ids(storeIds)} and date between ${from}::date and ${to}::date group by 1 order by 2 desc`);
  const dues = await rows<Record<string, string>>(sql`
    select d.category, round(sum(p.amount * least(1.0, (${to}::date - p.month + 1)::numeric / extract(day from (p.month + interval '1 month' - interval '1 day'))))) as amount
    from due_payments p join recurring_dues d on d.id = p.due_id
    where d.store_id in ${ids(storeIds)} and p.month between date_trunc('month', ${from}::date) and ${to}::date group by 1 order by 2 desc`);
  const ret = await one<Record<string, string>>(sql`select coalesce(sum(refund_amount),0) as v from returns where store_id in ${ids(storeIds)} and ${day("created_at")} between ${from}::date and ${to}::date`);
  const revenue = n(s.revenue) - n(disc.d), cogs = n(s.cogs);
  const expenses = exp.map((e) => ({ category: e.category, amount: n(e.amount) }));
  const monthly = dues.map((e) => ({ category: e.category, amount: n(e.amount) }));
  const opex = expenses.reduce((a, b) => a + b.amount, 0) + monthly.reduce((a, b) => a + b.amount, 0);
  const serviceCharges = n(svc.v), returns = n(ret.v);
  const gross = revenue - cogs - returns;
  return { revenue, cogs, returns, gross, serviceCharges, expenses, monthly, opex, net: gross + serviceCharges - opex, taxIncluded: n(disc.tax) };
}

export async function productMovement(storeIds: number[], days = 30) {
  return (await rows<Record<string, string>>(sql`
    select p.id, p.name, p.image, p.sku, c.name as category,
      coalesce(sum(si.qty) filter (where ${day("s.created_at")} > ${TODAY} - ${days}::int), 0) as sold,
      coalesce(sum(si.qty*(si.unit_price - si.unit_cost)) filter (where ${day("s.created_at")} > ${TODAY} - ${days}::int), 0) as profit,
      coalesce(sum(si.qty*si.unit_price) filter (where ${day("s.created_at")} > ${TODAY} - ${days}::int), 0) as revenue,
      (select coalesce(sum(qty),0) from store_stock ss where ss.product_id = p.id and ss.store_id in ${ids(storeIds)}) as stock,
      (select max(${day("s2.created_at")})::text from sale_items si2 join sales s2 on s2.id = si2.sale_id where si2.product_id = p.id and s2.store_id in ${ids(storeIds)}) as last_sold
    from products p join categories c on c.id = p.category_id
    left join sale_items si on si.product_id = p.id
    left join sales s on s.id = si.sale_id and s.store_id in ${ids(storeIds)} and s.status = 'paid'
    where p.is_active group by p.id, c.name order by sold desc`)).map((r) => ({
    id: n(r.id), name: r.name, image: r.image, sku: r.sku, category: r.category, sold: n(r.sold), profit: n(r.profit), revenue: n(r.revenue), stock: n(r.stock), lastSold: r.last_sold,
  }));
}

export async function attention(storeIds: number[]) {
  const cams = await rows<Record<string, string>>(sql`select c.name, s.name as store from cameras c join stores s on s.id = c.store_id where c.store_id in ${ids(storeIds)} and not c.is_online`);
  const missed = await one<Record<string, string>>(sql`
    select count(*) as plans, coalesce(sum(od),0) as amount from (
      select p.id, sum(sc.amount - sc.paid_amount) as od, count(*) as m from installment_plans p join installment_schedule sc on sc.plan_id = p.id
      where p.store_id in ${ids(storeIds)} and p.status='active' and sc.due_date < ${TODAY} and sc.paid_amount < sc.amount group by p.id having count(*) >= 2) x`);
  const low = await rows<Record<string, string>>(sql`
    select p.name, s.name as store, ss.qty, p.reorder_level,
      (select s2.name || ':' || ss2.qty from store_stock ss2 join stores s2 on s2.id = ss2.store_id where ss2.product_id = p.id and ss2.store_id <> ss.store_id and ss2.qty > p.reorder_level + 2 order by ss2.qty desc limit 1) as donor
    from store_stock ss join products p on p.id = ss.product_id join stores s on s.id = ss.store_id
    where ss.store_id in ${ids(storeIds)} and ss.qty <= p.reorder_level order by ss.qty limit 3`);
  const fbr = await one<Record<string, string>>(sql`
    select count(*) filter (where ${day("created_at")} = ${TODAY}) as today, count(*) filter (where fbr_status = 'failed') as failed, count(*) filter (where fbr_status = 'pending') as pending
    from sales where store_id in ${ids(storeIds)}`);
  const dues = await one<Record<string, string>>(sql`
    select count(*) as n, coalesce(sum(p.amount - p.paid_amount),0) as amount from due_payments p join recurring_dues d on d.id = p.due_id
    where d.store_id in ${ids(storeIds)} and p.paid_amount < p.amount and (p.month + (d.due_day - 1)) < ${TODAY}`);
  return {
    cams: cams.map((c) => ({ name: c.name, store: c.store })),
    missed: { plans: n(missed.plans), amount: n(missed.amount) },
    low: low.map((l) => ({ name: l.name, store: l.store, qty: n(l.qty), donor: l.donor })),
    fbr: { today: n(fbr.today), failed: n(fbr.failed), pending: n(fbr.pending) },
    dues: { n: n(dues.n), amount: n(dues.amount) },
  };
}
