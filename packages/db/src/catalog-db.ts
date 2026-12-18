/** Catalogue helpers that touch the database: shared by the sample data, add-products and the web importer. */
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { CATEGORIES } from "./catalog";

type Tx = Pick<typeof db, "select" | "insert" | "update">;

/**
 * Creates any missing categories and keeps name, icon, order and parent of existing ones in line with
 * catalog.ts. Returns slug -> id for every category in the database.
 */
export async function ensureCategories(tx: Tx = db) {
  const existing = await tx.select().from(t.categories);
  const bySlug = new Map(existing.map((c) => [c.slug, c]));
  const missing = CATEGORIES.filter((c) => !bySlug.has(c.slug));
  if (missing.length) {
    const added = await tx.insert(t.categories).values(missing.map(({ name, slug, icon, sort }) => ({ name, slug, icon, sort })))
      .onConflictDoNothing({ target: t.categories.slug }).returning();
    for (const c of added) bySlug.set(c.slug, c);
  }
  for (const c of CATEGORIES) {
    const row = bySlug.get(c.slug);
    if (!row) continue;
    const parentId = c.parent ? bySlug.get(c.parent)?.id ?? null : null;
    if (row.parentId !== parentId || row.sort !== c.sort || row.icon !== c.icon || row.name !== c.name) {
      await tx.update(t.categories).set({ parentId, sort: c.sort, icon: c.icon, name: c.name }).where(eq(t.categories.id, row.id));
    }
  }
  return new Map([...bySlug.values()].map((c) => [c.slug, c.id]));
}

/** Opening stock for newly added products in every active store, with a matching stock movement. */
export async function addOpeningStock(productRows: { id: number; reorderQty: number }[], ref: string, perStore?: number) {
  if (!productRows.length) return 0;
  const stores = await db.select().from(t.stores).where(eq(t.stores.isActive, true)).orderBy(t.stores.id);
  const weight = [1, 0.75, 0.4];
  const rows = stores.flatMap((s, i) => productRows.map((p) => ({
    storeId: s.id, productId: p.id, qty: perStore ?? Math.max(2, Math.round(p.reorderQty * (weight[i] ?? 0.5) * 1.2)),
  }))).filter((r) => r.qty > 0);
  for (let i = 0; i < rows.length; i += 1000) {
    const chunk = rows.slice(i, i + 1000);
    await db.insert(t.storeStock).values(chunk).onConflictDoNothing();
    await db.insert(t.stockMovements).values(chunk.map((r) => ({ storeId: r.storeId, productId: r.productId, qtyChange: r.qty, reason: "opening" as const, ref })));
  }
  return rows.length;
}

/** SKUs already in the database (one query, for large imports). */
export async function existingSkus(skus?: string[]) {
  const q = db.select({ sku: t.products.sku }).from(t.products);
  const rows = skus ? (skus.length ? await q.where(inArray(t.products.sku, skus)) : []) : await q;
  return new Set(rows.map((r) => r.sku));
}

export const countProducts = async () => Number((await db.select({ n: sql<number>`count(*)` }).from(t.products))[0].n);
