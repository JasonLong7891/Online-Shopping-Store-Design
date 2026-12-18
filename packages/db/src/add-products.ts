/**
 * Adds any catalogue products (catalog.ts) that are missing from the database, with opening stock in every
 * active store. It never deletes or changes sales, customers, stock history or prices you have edited.
 * Safe to run more than once.   Run: pnpm db:products
 */
import { and, eq, inArray } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { CATEGORIES, PRODUCTS, productRow } from "./catalog";

async function main() {
  // Categories: add the ones that don't exist yet
  await db.insert(t.categories).values(CATEGORIES.map((c) => ({ ...c }))).onConflictDoNothing({ target: t.categories.slug });
  const cats = await db.select().from(t.categories);
  const catId = (slug: string) => cats.find((c) => c.slug === slug)!.id;

  // Ceiling fans now have their own category
  const fans = catId("fans");
  const fanSkus = PRODUCTS.filter((p) => p[3] === "fans").map((p) => p[0]);
  const moved = await db.update(t.products).set({ categoryId: fans })
    .where(and(inArray(t.products.sku, fanSkus), eq(t.products.categoryId, catId("small-appliances")))).returning({ sku: t.products.sku });

  // Products: insert the ones whose SKU is not in the database
  const existing = new Set((await db.select({ sku: t.products.sku }).from(t.products)).map((r) => r.sku));
  const missing = PRODUCTS.filter((p) => !existing.has(p[0]));
  if (!missing.length) {
    console.log(`Nothing to add: all ${PRODUCTS.length} catalogue products are already in the database.${moved.length ? ` Moved ${moved.length} fan(s) to the Fans category.` : ""}`);
    process.exit(0);
  }
  const added = await db.insert(t.products).values(missing.map((p) => productRow(p, catId(p[3])))).returning();

  // Opening stock in every active store (bigger stores get more)
  const stores = await db.select().from(t.stores).where(eq(t.stores.isActive, true)).orderBy(t.stores.id);
  const weights = [1, 0.75, 0.4];
  const rows = stores.flatMap((s, si) => added.map((p) => ({ storeId: s.id, productId: p.id, qty: Math.max(2, Math.round(p.reorderQty * (weights[si] ?? 0.5) * 1.2)) })));
  if (rows.length) {
    await db.insert(t.storeStock).values(rows).onConflictDoNothing();
    await db.insert(t.stockMovements).values(rows.map((r) => ({ storeId: r.storeId, productId: r.productId, qtyChange: r.qty, reason: "opening" as const, ref: "New catalogue product" })));
  }
  console.log(`Added ${added.length} products with opening stock in ${stores.length} store(s):`);
  for (const p of added) console.log(`  ${p.sku}  ${p.name}`);
  if (moved.length) console.log(`Moved ${moved.length} fan(s) to the new Fans category.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
