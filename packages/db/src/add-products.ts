/**
 * Brings an existing database up to date with the bundled catalogue, without wiping anything:
 *  - adds missing categories (Computer parts and its subcategories) and keeps their order/parent in line;
 *  - adds the products from catalog.ts and catalog-web.ts whose SKU is not in the database yet,
 *    with opening stock in every active store.
 * It never deletes or changes sales, customers, stock history or prices you have edited.
 * Safe to run more than once.   Run: pnpm db:products
 */
import { and, eq, inArray } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { PRODUCTS, productRow } from "./catalog";
import { WEB_PRODUCTS } from "./catalog-web";
import { webProductRow, webSku } from "./web-utils";
import { addOpeningStock, ensureCategories, existingSkus } from "./catalog-db";

async function main() {
  const catIds = await ensureCategories();
  const catId = (slug: string) => catIds.get(slug)!;

  // Ceiling fans have their own category (since the previous update)
  const fanSkus = PRODUCTS.filter((p) => p[3] === "fans").map((p) => p[0]);
  const moved = await db.update(t.products).set({ categoryId: catId("fans") })
    .where(and(inArray(t.products.sku, fanSkus), eq(t.products.categoryId, catId("small-appliances")))).returning({ sku: t.products.sku });

  const have = await existingSkus();
  const curated = PRODUCTS.filter((p) => !have.has(p[0])).map((p) => productRow(p, catId(p[3])));
  const web = WEB_PRODUCTS.filter((w) => !have.has(webSku(w.name))).map((w) => webProductRow(w, catId(w.category)));
  const rows = [...curated, ...web];
  if (!rows.length) {
    console.log(`Nothing to add: all ${PRODUCTS.length + WEB_PRODUCTS.length} catalogue products are already in the database.${moved.length ? ` Moved ${moved.length} fan(s) to the Fans category.` : ""}`);
    process.exit(0);
  }
  const added = await db.insert(t.products).values(rows).onConflictDoNothing().returning();
  const stockRows = await addOpeningStock(added, "New catalogue product");

  const names = new Map([...catIds].map(([slug, id]) => [id, slug]));
  const perCat = new Map<string, number>();
  for (const p of added) perCat.set(names.get(p.categoryId)!, (perCat.get(names.get(p.categoryId)!) ?? 0) + 1);
  console.log(`Added ${added.length} products (opening stock: ${stockRows} store rows):`);
  for (const [slug, n] of [...perCat].sort()) console.log(`  ${slug.padEnd(18)} +${n}`);
  if (added.length < rows.length) console.log(`Skipped ${rows.length - added.length} whose name/link already exists under another SKU.`);
  if (moved.length) console.log(`Moved ${moved.length} fan(s) to the Fans category.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
