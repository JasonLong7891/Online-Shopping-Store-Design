/** Data for the solar design site and the admin's solar requests page. */
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { batteryKwh, inverterSpec, panelWatts, type ProductOption } from "@store/core";
import { db } from "./client";
import * as t from "./schema";

export const SOLAR_SLUGS = ["solar-panels", "solar-inverters", "solar-batteries"] as const;

/** Solar products in stock somewhere, with the panel watts / inverter kW / battery kWh read from their names. */
export async function solarCatalogue(): Promise<ProductOption[]> {
  const cats = await db.select({ id: t.categories.id, slug: t.categories.slug }).from(t.categories).where(inArray(t.categories.slug, [...SOLAR_SLUGS]));
  if (!cats.length) return [];
  const slugOf = new Map(cats.map((c) => [c.id, c.slug]));
  const rows = await db.select({ id: t.products.id, name: t.products.name, slug: t.products.slug, sku: t.products.sku, image: t.products.image, price: t.products.salePrice, categoryId: t.products.categoryId,
      stock: sql<number>`coalesce((select sum(s.qty) from ${t.storeStock} s where s.product_id = ${t.products.id}), 0)`.mapWith(Number) })
    .from(t.products)
    .where(and(eq(t.products.isActive, true), inArray(t.products.categoryId, cats.map((c) => c.id))));
  return rows.filter((r) => r.stock > 0 && r.price > 0).map((r) => {
    const base: ProductOption = { id: r.id, name: r.name, slug: r.slug, sku: r.sku, image: r.image, price: r.price };
    const slug = slugOf.get(r.categoryId);
    if (slug === "solar-panels") return { ...base, panelW: panelWatts(r.name) };
    if (slug === "solar-inverters") { const s = inverterSpec(r.name); return { ...base, inverterKw: s.kw, inverterType: s.type }; }
    return { ...base, batteryKwh: batteryKwh(r.name) };
  });
}

/** Counts for the solar site's "in our store" panel. */
export async function solarCounts() {
  const rows = await db.select({ slug: t.categories.slug, n: sql<number>`count(${t.products.id})`.mapWith(Number) })
    .from(t.categories).leftJoin(t.products, and(eq(t.products.categoryId, t.categories.id), eq(t.products.isActive, true)))
    .where(inArray(t.categories.slug, [...SOLAR_SLUGS])).groupBy(t.categories.slug);
  return Object.fromEntries(rows.map((r) => [r.slug, r.n])) as Record<(typeof SOLAR_SLUGS)[number], number>;
}

export type NewSolarRequest = typeof t.solarRequests.$inferInsert;
export const SOLAR_STATUSES = ["new", "contacted", "surveyed", "quoted", "installed", "cancelled"] as const;

export async function addSolarRequest(r: NewSolarRequest) {
  const [row] = await db.insert(t.solarRequests).values(r).returning({ id: t.solarRequests.id });
  return row.id;
}

export async function listSolarRequests(status?: string) {
  const where = status && (SOLAR_STATUSES as readonly string[]).includes(status) ? eq(t.solarRequests.status, status) : undefined;
  return db.select().from(t.solarRequests).where(where).orderBy(desc(t.solarRequests.createdAt)).limit(300);
}

export async function solarRequestCounts() {
  const rows = await db.select({ status: t.solarRequests.status, n: sql<number>`count(*)`.mapWith(Number) }).from(t.solarRequests).groupBy(t.solarRequests.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;
}

export async function updateSolarRequest(id: number, patch: { status?: string; notes?: string }) {
  const set: Partial<typeof t.solarRequests.$inferInsert> = {};
  if (patch.status && (SOLAR_STATUSES as readonly string[]).includes(patch.status)) set.status = patch.status;
  if (typeof patch.notes === "string") set.notes = patch.notes.slice(0, 2000);
  if (Object.keys(set).length) await db.update(t.solarRequests).set(set).where(eq(t.solarRequests.id, id));
}
