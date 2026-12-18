/** Shared data access and business services used by both websites. Server-side only. */
import { and, asc, desc, eq, gte, ilike, inArray, lt, lte, or, sql } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { buildSchedule, quotePlan, taxIncluded, allocatePayment, today as todayISO, type PlanQuote } from "@store/core";
import { postToFbr, fbrPaymentMode, type PayMethod } from "@store/core/server";

// ---------------------------------------------------------------- catalog
/** Categories in menu order: each top-level category followed by its subcategories. */
export async function listCategories() {
  return db.select().from(t.categories).orderBy(
    sql`coalesce((select pc.sort from categories pc where pc.id = ${t.categories.parentId}), ${t.categories.sort})`,
    sql`${t.categories.parentId} nulls first`, asc(t.categories.sort));
}

export interface ProductFilter {
  /** A category slug. A parent category (Computer parts) includes all its subcategories. */
  category?: string;
  q?: string;
  /** One or more brand names (exact match). */
  brands?: string[];
  limit?: number;
  offset?: number;
  storeId?: number;
  sort?: "popular" | "price_asc" | "price_desc" | "newest";
  installmentsOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

/** WHERE clause shared by the product list, its count and the brand counts. */
function productWhere(f: ProductFilter, opts: { skipBrands?: boolean } = {}) {
  const where = [eq(t.products.isActive, true)];
  if (f.category) where.push(or(eq(t.categories.slug, f.category), sql`${t.categories.parentId} = (select id from categories where slug = ${f.category})`)!);
  if (f.q) {
    // Every word must match the name, brand or SKU, so "ryzen 5600" finds "AMD Ryzen 5 5600 Processor".
    for (const w of f.q.trim().split(/\s+/).filter(Boolean).slice(0, 6)) {
      where.push(or(ilike(t.products.name, `%${w}%`), ilike(t.products.brand, `%${w}%`), ilike(t.products.sku, `%${w}%`))!);
    }
  }
  if (!opts.skipBrands && f.brands?.length) where.push(inArray(t.products.brand, f.brands));
  if (f.installmentsOnly) where.push(eq(t.products.installmentEligible, true));
  if (f.minPrice) where.push(gte(t.products.salePrice, f.minPrice));
  if (f.maxPrice) where.push(lte(t.products.salePrice, f.maxPrice));
  return and(...where);
}

/** Products with total stock (all stores, or one store) and units sold in the last 90 days for "popular" sort. */
export async function listProducts(f: ProductFilter = {}) {
  const stockExpr = f.storeId
    ? sql<number>`coalesce((select qty from store_stock ss where ss.product_id = ${t.products.id} and ss.store_id = ${f.storeId}), 0)`
    : sql<number>`coalesce((select sum(qty) from store_stock ss where ss.product_id = ${t.products.id}), 0)`;
  const sold = sql<number>`coalesce((select sum(si.qty) from sale_items si join sales s on s.id = si.sale_id where si.product_id = ${t.products.id} and s.created_at > now() - interval '90 days'), 0)`;
  const order = f.sort === "price_asc" ? [asc(t.products.salePrice), asc(t.products.id)]
    : f.sort === "price_desc" ? [desc(t.products.salePrice), asc(t.products.id)]
    : f.sort === "newest" ? [desc(t.products.id)]
    : [desc(sold), asc(t.products.salePrice), asc(t.products.id)];
  return db.select({
    id: t.products.id, sku: t.products.sku, slug: t.products.slug, name: t.products.name, brand: t.products.brand,
    salePrice: t.products.salePrice, costPrice: t.products.costPrice, image: t.products.image, reorderLevel: t.products.reorderLevel,
    installmentEligible: t.products.installmentEligible, warrantyMonths: t.products.warrantyMonths,
    category: t.categories.name, categorySlug: t.categories.slug, categoryIcon: t.categories.icon,
    stock: stockExpr.mapWith(Number), sold90: sold.mapWith(Number),
  }).from(t.products).innerJoin(t.categories, eq(t.categories.id, t.products.categoryId))
    .where(productWhere(f)).orderBy(...order).limit(f.limit ?? 100).offset(f.offset ?? 0);
}

/** How many products match a filter (for pagination). */
export async function countProducts(f: ProductFilter = {}) {
  const [r] = await db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(t.products)
    .innerJoin(t.categories, eq(t.categories.id, t.products.categoryId)).where(productWhere(f));
  return r.n;
}

/** Brands within a filter (ignoring the brand filter itself), most products first. */
export async function brandCounts(f: ProductFilter = {}) {
  const n = sql<number>`count(*)`.mapWith(Number);
  return db.select({ brand: t.products.brand, n }).from(t.products)
    .innerJoin(t.categories, eq(t.categories.id, t.products.categoryId))
    .where(productWhere(f, { skipBrands: true })).groupBy(t.products.brand).orderBy(desc(n), asc(t.products.brand));
}

/** Product count per category id (active products only). Parents are not rolled up here. */
export async function categoryCounts() {
  const rows = await db.select({ id: t.products.categoryId, n: sql<number>`count(*)`.mapWith(Number) })
    .from(t.products).where(eq(t.products.isActive, true)).groupBy(t.products.categoryId);
  return new Map(rows.map((r) => [r.id, r.n]));
}

export async function productBySlug(slug: string) {
  const [p] = await db.select({ product: t.products, category: t.categories }).from(t.products)
    .innerJoin(t.categories, eq(t.categories.id, t.products.categoryId)).where(eq(t.products.slug, slug));
  if (!p) return null;
  const stock = await db.select({ storeId: t.stores.id, store: t.stores.name, city: t.stores.city, qty: sql<number>`coalesce(${t.storeStock.qty},0)`.mapWith(Number) })
    .from(t.stores).leftJoin(t.storeStock, and(eq(t.storeStock.storeId, t.stores.id), eq(t.storeStock.productId, p.product.id)))
    .where(eq(t.stores.isActive, true)).orderBy(asc(t.stores.id));
  const [lastLot] = await db.select({ year: t.purchaseItems.yearOfManufacture, warranty: t.purchaseItems.warrantyDetails })
    .from(t.purchaseItems).where(eq(t.purchaseItems.productId, p.product.id)).orderBy(desc(t.purchaseItems.id)).limit(1);
  return { ...p.product, category: p.category, stock, yearOfManufacture: lastLot?.year ?? null };
}

export async function activeStores() {
  return db.select().from(t.stores).where(eq(t.stores.isActive, true)).orderBy(asc(t.stores.id));
}

// ---------------------------------------------------------------- sales service
export interface SaleLine { productId: number; qty: number; unitPrice?: number; serialNumber?: string }
export interface NewSale {
  storeId: number;
  channel: "pos" | "online";
  customerId?: number | null;
  lines: SaleLine[];
  discount?: number;
  method: PayMethod;
  providerRef?: string;
  userId?: number | null;
  installment?: { downPayment: number; months: number; guarantorName?: string; guarantorCnic?: string; guarantorPhone?: string } | null;
  date?: Date; // for seeding history
}

export class SaleError extends Error {}

const pad = (n: number, w = 5) => String(n).padStart(w, "0");

/** Creates a sale (and installment plan when chosen) in one transaction, moves stock, then reports it to FBR. */
export async function createSale(input: NewSale, opts: { skipFbr?: boolean } = {}) {
  if (!input.lines.length) throw new SaleError("The cart is empty");
  const result = await db.transaction(async (tx) => {
    const ids = input.lines.map((l) => l.productId);
    const prods = await tx.select().from(t.products).where(inArray(t.products.id, ids));
    const byId = new Map(prods.map((p) => [p.id, p]));
    let subtotal = 0;
    const lines = input.lines.map((l) => {
      const p = byId.get(l.productId);
      if (!p) throw new SaleError(`Product ${l.productId} not found`);
      if (l.qty <= 0) throw new SaleError("Quantity must be at least 1");
      const unitPrice = l.unitPrice ?? p.salePrice;
      subtotal += unitPrice * l.qty;
      return { ...l, unitPrice, unitCost: p.costPrice, product: p };
    });
    const discount = Math.max(0, Math.min(input.discount ?? 0, subtotal));
    const total = subtotal - discount;

    // Stock check and decrement (row locks prevent two tills selling the last unit)
    for (const l of lines) {
      const [row] = await tx.select().from(t.storeStock)
        .where(and(eq(t.storeStock.storeId, input.storeId), eq(t.storeStock.productId, l.productId))).for("update");
      if (!row || row.qty < l.qty) throw new SaleError(`Not enough stock for ${l.product.name} at this store`);
      await tx.update(t.storeStock).set({ qty: row.qty - l.qty })
        .where(and(eq(t.storeStock.storeId, input.storeId), eq(t.storeStock.productId, l.productId)));
    }

    let quote: PlanQuote | null = null;
    if (input.installment) {
      if (!input.customerId) throw new SaleError("Installment sales need a registered customer");
      if (lines.some((l) => !l.product.installmentEligible)) throw new SaleError("One of the items is not available on installments");
      quote = quotePlan({ cashPrice: total, downPayment: input.installment.downPayment, months: input.installment.months });
    }

    const [{ n }] = await tx.execute<{ n: string }>(sql`select nextval('invoice_seq') as n`);
    const year = (input.date ?? new Date()).getFullYear();
    const invoiceNumber = `INV-${year}-${pad(Number(n))}`;
    const createdAt = input.date ?? new Date();
    const [sale] = await tx.insert(t.sales).values({
      invoiceNumber, storeId: input.storeId, customerId: input.customerId ?? null, channel: input.channel,
      mode: quote ? "installment" : "full", status: "paid", subtotal, discount, total, taxIncluded: taxIncluded(total),
      createdBy: input.userId ?? null, createdAt, fbrStatus: "pending",
    }).returning();
    await tx.insert(t.saleItems).values(lines.map((l) => ({
      saleId: sale.id, productId: l.productId, qty: l.qty, unitPrice: l.unitPrice, unitCost: l.unitCost, serialNumber: l.serialNumber ?? null,
    })));
    await tx.insert(t.stockMovements).values(lines.map((l) => ({
      storeId: input.storeId, productId: l.productId, qtyChange: -l.qty, reason: "sale" as const, ref: invoiceNumber, userId: input.userId ?? null, createdAt,
    })));

    let plan: typeof t.installmentPlans.$inferSelect | null = null;
    if (quote && input.installment) {
      const startDate = createdAt.toISOString().slice(0, 10);
      const [{ pn }] = await tx.execute<{ pn: string }>(sql`select nextval('plan_seq') as pn`);
      [plan] = await tx.insert(t.installmentPlans).values({
        planNumber: `PL-${pad(Number(pn), 4)}`, saleId: sale.id, customerId: input.customerId!, storeId: input.storeId,
        cashPrice: quote.cashPrice, downPayment: quote.downPayment, months: quote.months, markupBps: quote.markupBps,
        serviceCharge: quote.serviceCharge, financedTotal: quote.financedTotal, monthlyAmount: quote.monthly, startDate,
        guarantorName: input.installment.guarantorName, guarantorCnic: input.installment.guarantorCnic, guarantorPhone: input.installment.guarantorPhone,
        createdAt,
      }).returning();
      await tx.insert(t.installmentSchedule).values(buildSchedule(quote, startDate).map((r) => ({ ...r, planId: plan!.id })));
      await tx.insert(t.payments).values({ storeId: input.storeId, saleId: sale.id, planId: plan.id, kind: "down_payment", amount: quote.downPayment, method: input.method, providerRef: input.providerRef, receivedBy: input.userId ?? null, createdAt });
    } else {
      await tx.insert(t.payments).values({ storeId: input.storeId, saleId: sale.id, kind: "sale", amount: total, method: input.method, providerRef: input.providerRef, receivedBy: input.userId ?? null, createdAt });
    }
    return { sale, plan, quote };
  });
  if (!opts.skipFbr) await syncSaleToFbr(result.sale.id);
  return result;
}

/** Report a sale to FBR. Failures are kept and retried later, so a sale is never blocked by the internet. */
export async function syncSaleToFbr(saleId: number) {
  const [row] = await db.select({ sale: t.sales, store: t.stores, customer: t.customers }).from(t.sales)
    .innerJoin(t.stores, eq(t.stores.id, t.sales.storeId)).leftJoin(t.customers, eq(t.customers.id, t.sales.customerId))
    .where(eq(t.sales.id, saleId));
  if (!row || row.sale.fbrStatus === "synced") return row?.sale.fbrInvoiceNumber ?? null;
  const items = await db.select({ i: t.saleItems, p: t.products }).from(t.saleItems).innerJoin(t.products, eq(t.products.id, t.saleItems.productId)).where(eq(t.saleItems.saleId, saleId));
  const [pay] = await db.select().from(t.payments).where(eq(t.payments.saleId, saleId)).limit(1);
  const res = await postToFbr({
    posId: row.store.fbrPosId ?? "000000", usin: row.sale.invoiceNumber, dateTime: row.sale.createdAt,
    buyerName: row.customer?.name, buyerCnic: row.customer?.cnic ?? undefined, buyerPhone: row.customer?.phone,
    total: row.sale.total, tax: row.sale.taxIncluded, discount: row.sale.discount, paymentMode: fbrPaymentMode(pay?.method ?? "cash"),
    items: items.map(({ i, p }) => { const tot = i.unitPrice * i.qty; const tax = taxIncluded(tot); return { code: p.sku, name: p.name, qty: i.qty, total: tot, taxCharged: tax, saleValue: tot - tax }; }),
  });
  await db.update(t.sales).set(res.ok
    ? { fbrStatus: "synced", fbrInvoiceNumber: res.invoiceNumber, fbrAttempts: sql`${t.sales.fbrAttempts} + 1`, fbrLastError: null }
    : { fbrStatus: "failed", fbrAttempts: sql`${t.sales.fbrAttempts} + 1`, fbrLastError: res.error }).where(eq(t.sales.id, saleId));
  return res.invoiceNumber ?? null;
}

export async function retryPendingFbr(limit = 50) {
  const rows = await db.select({ id: t.sales.id }).from(t.sales).where(inArray(t.sales.fbrStatus, ["pending", "failed"])).limit(limit);
  for (const r of rows) await syncSaleToFbr(r.id);
  return rows.length;
}

// ---------------------------------------------------------------- installments service
export async function planWithSchedule(planId: number) {
  const [row] = await db.select({ plan: t.installmentPlans, customer: t.customers, store: t.stores, sale: t.sales })
    .from(t.installmentPlans).innerJoin(t.customers, eq(t.customers.id, t.installmentPlans.customerId))
    .innerJoin(t.stores, eq(t.stores.id, t.installmentPlans.storeId)).innerJoin(t.sales, eq(t.sales.id, t.installmentPlans.saleId))
    .where(eq(t.installmentPlans.id, planId));
  if (!row) return null;
  const schedule = await db.select().from(t.installmentSchedule).where(eq(t.installmentSchedule.planId, planId)).orderBy(asc(t.installmentSchedule.number));
  const items = await db.select({ name: t.products.name, image: t.products.image, sku: t.products.sku }).from(t.saleItems).innerJoin(t.products, eq(t.products.id, t.saleItems.productId)).where(eq(t.saleItems.saleId, row.sale.id));
  const followUps = await db.select({ f: t.followUps, user: t.users.name }).from(t.followUps).leftJoin(t.users, eq(t.users.id, t.followUps.userId)).where(eq(t.followUps.planId, planId)).orderBy(desc(t.followUps.createdAt));
  const paidTotal = schedule.reduce((s, r) => s + r.paidAmount, 0);
  return { ...row, schedule, items, followUps, paidTotal };
}

/** Records an installment payment, spreading it across unpaid months oldest first. */
export async function recordInstallmentPayment(planId: number, amount: number, method: PayMethod, userId?: number | null, providerRef?: string, at?: Date) {
  if (!Number.isInteger(amount) || amount <= 0) throw new SaleError("Enter a payment amount");
  return db.transaction(async (tx) => {
    const [plan] = await tx.select().from(t.installmentPlans).where(eq(t.installmentPlans.id, planId)).for("update");
    if (!plan) throw new SaleError("Plan not found");
    const rows = await tx.select().from(t.installmentSchedule).where(eq(t.installmentSchedule.planId, planId)).orderBy(asc(t.installmentSchedule.number));
    const outstanding = rows.reduce((s, r) => s + r.amount - r.paidAmount, 0);
    if (amount > outstanding) throw new SaleError(`Only ${outstanding} is left on this plan`);
    const { paid } = allocatePayment(rows, amount);
    const when = at ?? new Date();
    for (let i = 0; i < rows.length; i++) if (paid[i] !== rows[i].paidAmount)
      await tx.update(t.installmentSchedule).set({ paidAmount: paid[i], paidAt: paid[i] >= rows[i].amount ? when : rows[i].paidAt }).where(eq(t.installmentSchedule.id, rows[i].id));
    await tx.insert(t.payments).values({ storeId: plan.storeId, planId, kind: "installment", amount, method, providerRef, receivedBy: userId ?? null, createdAt: when });
    if (amount === outstanding) await tx.update(t.installmentPlans).set({ status: "completed" }).where(eq(t.installmentPlans.id, planId));
    return { remaining: outstanding - amount };
  });
}

/** Plans with their overdue figures, computed in SQL so lists stay fast with thousands of plans. */
export async function planSummaries(opts: { storeIds?: number[]; customerId?: number; filter?: "overdue" | "week" | "active" | "completed" | "all"; limit?: number; q?: string } = {}) {
  const today = todayISO();
  const overdue = sql<number>`coalesce((select sum(amount - paid_amount) from installment_schedule s where s.plan_id = ${t.installmentPlans.id} and s.due_date < ${today} and s.paid_amount < s.amount), 0)`.mapWith(Number);
  const missed = sql<number>`coalesce((select count(*) from installment_schedule s where s.plan_id = ${t.installmentPlans.id} and s.due_date < ${today} and s.paid_amount < s.amount), 0)`.mapWith(Number);
  const outstanding = sql<number>`coalesce((select sum(amount - paid_amount) from installment_schedule s where s.plan_id = ${t.installmentPlans.id}), 0)`.mapWith(Number);
  const nextDue = sql<string | null>`(select min(due_date)::text from installment_schedule s where s.plan_id = ${t.installmentPlans.id} and s.paid_amount < s.amount)`;
  const product = sql<string>`(select string_agg(p.name, ', ') from sale_items si join products p on p.id = si.product_id where si.sale_id = ${t.installmentPlans.saleId})`;
  const where = [];
  if (opts.storeIds) where.push(inArray(t.installmentPlans.storeId, opts.storeIds));
  if (opts.customerId) where.push(eq(t.installmentPlans.customerId, opts.customerId));
  if (opts.q) where.push(or(ilike(t.customers.name, `%${opts.q}%`), ilike(t.customers.phone, `%${opts.q}%`), ilike(t.installmentPlans.planNumber, `%${opts.q}%`))!);
  if (opts.filter === "completed") where.push(eq(t.installmentPlans.status, "completed"));
  else if (opts.filter && opts.filter !== "all") where.push(eq(t.installmentPlans.status, "active"));
  if (opts.filter === "overdue") where.push(sql`${overdue} > 0`);
  if (opts.filter === "week") where.push(sql`exists (select 1 from installment_schedule s where s.plan_id = ${t.installmentPlans.id} and s.paid_amount < s.amount and s.due_date between ${today} and (${today}::date + 7))`);
  return db.select({
    id: t.installmentPlans.id, planNumber: t.installmentPlans.planNumber, status: t.installmentPlans.status, storeId: t.installmentPlans.storeId,
    customerId: t.customers.id, customer: t.customers.name, phone: t.customers.phone, monthly: t.installmentPlans.monthlyAmount,
    months: t.installmentPlans.months, startDate: t.installmentPlans.startDate, cashPrice: t.installmentPlans.cashPrice,
    product, overdue, missed, outstanding, nextDue,
  }).from(t.installmentPlans).innerJoin(t.customers, eq(t.customers.id, t.installmentPlans.customerId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(opts.filter === "overdue" ? desc(overdue) : desc(t.installmentPlans.id)).limit(opts.limit ?? 200);
}


// ---------------------------------------------------------------- inventory and purchasing services
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Reason = (typeof t.movementEnum.enumValues)[number];

/** Changes stock at one store and writes the movement. Refuses to go below zero. */
async function moveStock(tx: Tx, storeId: number, productId: number, change: number, reason: Reason, ref: string | null, userId: number | null) {
  await tx.insert(t.storeStock).values({ storeId, productId, qty: 0 }).onConflictDoNothing();
  const [row] = await tx.select().from(t.storeStock).where(and(eq(t.storeStock.storeId, storeId), eq(t.storeStock.productId, productId))).for("update");
  if (row.qty + change < 0) throw new SaleError(`Only ${row.qty} in stock`);
  await tx.update(t.storeStock).set({ qty: row.qty + change }).where(and(eq(t.storeStock.storeId, storeId), eq(t.storeStock.productId, productId)));
  await tx.insert(t.stockMovements).values({ storeId, productId, qtyChange: change, reason, ref, userId });
}

export async function adjustStock(storeId: number, productId: number, change: number, note: string, userId: number) {
  if (!Number.isInteger(change) || change === 0) throw new SaleError("Enter how many units to add or remove");
  return db.transaction((tx) => moveStock(tx, storeId, productId, change, "adjustment", note || "Stock count", userId));
}

export async function transferStock(fromStore: number, toStore: number, productId: number, qty: number, userId: number) {
  if (fromStore === toStore) throw new SaleError("Pick two different stores");
  if (!Number.isInteger(qty) || qty <= 0) throw new SaleError("Enter a quantity");
  const ref = `TR-${Date.now().toString(36).toUpperCase()}`;
  await db.transaction(async (tx) => {
    await moveStock(tx, fromStore, productId, -qty, "transfer_out", ref, userId);
    await moveStock(tx, toStore, productId, qty, "transfer_in", ref, userId);
  });
  return ref;
}

export interface NewPurchase {
  storeId: number; vendorId: number; date: string; mode: "cash" | "credit"; amountPaid: number; method: PayMethod;
  items: { productId: number; qty: number; unitCost: number; yearOfManufacture: number; warrantyMonths: number; warrantyDetails?: string }[];
}
/** Receives goods from a vendor: purchase, items, stock in, and the first payment. */
export async function receivePurchase(p: NewPurchase, userId: number) {
  if (!p.items.length) throw new SaleError("Add at least one item");
  for (const i of p.items) if (i.qty <= 0 || i.unitCost <= 0) throw new SaleError("Every item needs a quantity and a unit cost");
  const total = p.items.reduce((s, i) => s + i.qty * i.unitCost, 0);
  const paid = p.mode === "cash" ? total : Math.max(0, Math.min(p.amountPaid, total));
  return db.transaction(async (tx) => {
    const [v] = await tx.select().from(t.vendors).where(eq(t.vendors.id, p.vendorId));
    if (!v) throw new SaleError("Vendor not found");
    const [{ n }] = await tx.execute<{ n: string }>(sql`select nextval('po_seq') as n`);
    const poNumber = `PO-${p.date.slice(0, 4)}-${pad(Number(n), 4)}`;
    const due = new Date(p.date); due.setDate(due.getDate() + (p.mode === "credit" ? v.creditDays || 30 : 0));
    const [po] = await tx.insert(t.purchases).values({ poNumber, storeId: p.storeId, vendorId: p.vendorId, date: p.date, mode: p.mode, total, amountPaid: paid, dueDate: due.toISOString().slice(0, 10) }).returning();
    await tx.insert(t.purchaseItems).values(p.items.map((i) => ({ ...i, warrantyDetails: i.warrantyDetails ?? "", purchaseId: po.id })));
    for (const i of p.items) await moveStock(tx, p.storeId, i.productId, i.qty, "purchase", poNumber, userId);
    if (paid > 0) await tx.insert(t.vendorPayments).values({ purchaseId: po.id, date: p.date, amount: paid, method: p.method });
    return po;
  });
}

export async function payVendor(purchaseId: number, amount: number, method: PayMethod, date: string) {
  return db.transaction(async (tx) => {
    const [po] = await tx.select().from(t.purchases).where(eq(t.purchases.id, purchaseId)).for("update");
    if (!po) throw new SaleError("Purchase not found");
    if (amount <= 0 || amount > po.total - po.amountPaid) throw new SaleError(`Enter up to ${po.total - po.amountPaid}`);
    await tx.update(t.purchases).set({ amountPaid: po.amountPaid + amount }).where(eq(t.purchases.id, purchaseId));
    await tx.insert(t.vendorPayments).values({ purchaseId, date, amount, method });
  });
}

/** Return an item: refund, optionally put it back in stock. */
export async function recordReturn(r: { saleId: number; productId: number; qty: number; refundAmount: number; reason: string; restock: boolean; method: PayMethod }, userId: number) {
  return db.transaction(async (tx) => {
    const [sale] = await tx.select().from(t.sales).where(eq(t.sales.id, r.saleId));
    if (!sale) throw new SaleError("Invoice not found");
    const [item] = await tx.select().from(t.saleItems).where(and(eq(t.saleItems.saleId, r.saleId), eq(t.saleItems.productId, r.productId)));
    if (!item) throw new SaleError("That product is not on this invoice");
    const [{ already }] = await tx.select({ already: sql<number>`coalesce(sum(qty),0)`.mapWith(Number) }).from(t.returns).where(and(eq(t.returns.saleId, r.saleId), eq(t.returns.productId, r.productId)));
    if (r.qty <= 0 || r.qty + already > item.qty) throw new SaleError(`Only ${item.qty - already} can be returned`);
    if (r.refundAmount < 0 || r.refundAmount > item.unitPrice * r.qty) throw new SaleError("Refund is more than the price paid");
    await tx.insert(t.returns).values({ saleId: r.saleId, productId: r.productId, storeId: sale.storeId, qty: r.qty, refundAmount: r.refundAmount, reason: r.reason, restock: r.restock });
    if (r.restock) await moveStock(tx, sale.storeId, r.productId, r.qty, "return", sale.invoiceNumber, userId);
    if (r.refundAmount > 0) await tx.insert(t.payments).values({ storeId: sale.storeId, saleId: sale.id, kind: "refund", amount: -r.refundAmount, method: r.method, receivedBy: userId });
  });
}

export { and, asc, desc, eq, gte, inArray, lt, lte, sql };
