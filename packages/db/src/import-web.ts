/**
 * Web importer: pulls every product the shops in web-sources.ts list in their public feeds, sorts each one
 * into our categories, and adds the new ones to the database. It never deletes anything, and it doesn't touch
 * sales, customers, stock history or prices you have set (unless you pass --update-prices).
 *
 *   pnpm db:import-web                      all shops
 *   pnpm db:import-web --source techmatched  one shop (comma-separate several)
 *   pnpm db:import-web --dry-run            fetch and show what would be added, change nothing
 *   pnpm db:import-web --save web.json      also save what was fetched; --from web.json imports it offline
 *   pnpm db:import-web --update-prices      refresh prices of products added by earlier imports
 *   pnpm db:import-web --fix-categories     move products added by earlier imports to the category the current rules give
 *   pnpm db:import-web --per-category 50    cap how many new products each category gets
 *   pnpm db:import-web --no-stock           add products without opening stock (shown as out of stock)
 *   pnpm db:import-web --sources-file my-shops.json   read the shop list from a JSON file instead of web-sources.ts
 *
 * Polite by design: it reads robots.txt first and skips a shop that disallows its feed, sends one request at a
 * time with a pause between them, and identifies itself with a clear User-Agent.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { and, eq, inArray, like } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { WEB_SOURCES, type WebSource } from "./web-sources";
import { parseShopify, parseWoo, robotsAllows, shopifyFeedPath, USER_AGENT, wooFeedPath, type ParsedFeed, type SkipReason } from "./web-import-lib";
import { webProductRow, webSku, type WebItem } from "./web-utils";
import { addOpeningStock, ensureCategories, existingSkus } from "./catalog-db";
import { printCategoryCounts } from "./category-counts";

// ---------------------------------------------------------------- options

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const opt = (name: string) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const OPTS = {
  sources: opt("source")?.split(",").map((s) => s.trim().toLowerCase()),
  dryRun: flag("dry-run"),
  save: opt("save"),
  from: opt("from"),
  updatePrices: flag("update-prices"),
  fixCategories: flag("fix-categories"),
  perCategory: opt("per-category") ? Number(opt("per-category")) : Infinity,
  maxPages: opt("max-pages") ? Number(opt("max-pages")) : 60,
  delayMs: opt("delay") ? Number(opt("delay")) : 1500,
  stock: flag("no-stock") ? 0 : opt("stock") ? Number(opt("stock")) : undefined,
  sourcesFile: opt("sources-file"),
};

// ---------------------------------------------------------------- polite fetching

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, attempt = 1): Promise<Response> {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json,text/plain;q=0.9,*/*;q=0.5" }, signal: AbortSignal.timeout(30_000), redirect: "follow" });
  if ((res.status === 429 || res.status >= 500) && attempt < 3) {
    const wait = Number(res.headers.get("retry-after")) * 1000 || 5000 * attempt;
    console.log(`    ${res.status} from the shop, waiting ${Math.round(wait / 1000)}s and trying again`);
    await sleep(wait);
    return get(url, attempt + 1);
  }
  return res;
}

async function robotsFor(source: WebSource) {
  try {
    const res = await get(`${source.base}/robots.txt`);
    return res.ok ? await res.text() : "";
  } catch {
    return ""; // no robots.txt (or unreachable): nothing disallowed
  }
}

async function fetchSource(source: WebSource): Promise<ParsedFeed & { pages: number; error?: string }> {
  const out: ParsedFeed & { pages: number; error?: string } = { items: [], skipped: {}, pages: 0 };
  const robots = await robotsFor(source);
  const feed = source.kind === "woocommerce" ? wooFeedPath : shopifyFeedPath;
  if (!robotsAllows(robots, feed(1))) return { ...out, error: "robots.txt disallows its product feed, skipped" };
  for (let page = 1; page <= OPTS.maxPages; page++) {
    await sleep(page === 1 ? 300 : OPTS.delayMs);
    let res: Response;
    try {
      res = await get(source.base + feed(page));
    } catch (e) {
      out.error = `stopped at page ${page}: ${(e as Error).message}`;
      break;
    }
    // WooCommerce answers 400 past the last page; Shopify answers an empty list.
    if (res.status === 400 && page > 1) break;
    if (!res.ok) { out.error = `page ${page} answered HTTP ${res.status}`; break; }
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("json")) { out.error = `page ${page} is not JSON (the shop may be blocking automated requests)`; break; }
    const json = await res.json();
    const parsed = source.kind === "woocommerce" ? parseWoo(json, source) : parseShopify(json, source);
    const count = source.kind === "woocommerce" ? (json as unknown[]).length : ((json as { products?: unknown[] }).products ?? []).length;
    out.pages = page;
    out.items.push(...parsed.items);
    for (const [k, v] of Object.entries(parsed.skipped)) out.skipped[k as SkipReason] = (out.skipped[k as SkipReason] ?? 0) + (v ?? 0);
    process.stdout.write(`\r    page ${page}: ${out.items.length} usable products so far`);
    const totalPages = Number(res.headers.get("x-wp-totalpages") ?? 0);
    if (!count || (totalPages && page >= totalPages)) break;
  }
  process.stdout.write("\n");
  return out;
}

// ---------------------------------------------------------------- main

async function collect(): Promise<WebItem[]> {
  if (OPTS.from) {
    const items = JSON.parse(readFileSync(OPTS.from, "utf8")) as WebItem[];
    console.log(`Read ${items.length} products from ${OPTS.from}`);
    return items;
  }
  const list: WebSource[] = OPTS.sourcesFile ? JSON.parse(readFileSync(OPTS.sourcesFile, "utf8")) : WEB_SOURCES;
  const sources = list.filter((s) => !OPTS.sources || OPTS.sources.includes(s.id));
  if (!sources.length) {
    console.error(`No such shop. Choose from: ${list.map((s) => s.id).join(", ")}`);
    process.exit(1);
  }
  const all: WebItem[] = [];
  for (const s of sources) {
    console.log(`\n${s.name} (${s.base})`);
    const r = await fetchSource(s);
    const skipped = Object.entries(r.skipped).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(", ");
    console.log(`    ${r.items.length} usable products from ${r.pages} page(s)${skipped ? `; left out: ${skipped}` : ""}`);
    if (r.error) console.log(`    note: ${r.error}`);
    all.push(...r.items);
  }
  if (OPTS.save) {
    writeFileSync(OPTS.save, JSON.stringify(all, null, 1));
    console.log(`\nSaved ${all.length} products to ${OPTS.save}`);
  }
  return all;
}

async function main() {
  const items = await collect();

  // The same product at two shops: keep the first shop's listing (shops are listed in order of preference).
  const bySku = new Map<string, WebItem>();
  for (const it of items) if (!bySku.has(webSku(it.name))) bySku.set(webSku(it.name), it);
  console.log(`\n${bySku.size} different products (${items.length - bySku.size} duplicates across shops)`);

  const catIds = OPTS.dryRun ? null : await ensureCategories();
  const have = OPTS.dryRun ? new Set<string>() : await existingSkus();
  const perCat = new Map<string, number>();
  const fresh: WebItem[] = [];
  for (const [sku, it] of bySku) {
    if (have.has(sku)) continue;
    const n = perCat.get(it.category) ?? 0;
    if (n >= OPTS.perCategory) continue;
    perCat.set(it.category, n + 1);
    fresh.push(it);
  }

  console.log(`\n${OPTS.dryRun ? "Would add" : "Adding"} ${fresh.length} new products:`);
  for (const [slug, n] of [...perCat].sort((a, b) => b[1] - a[1])) console.log(`  ${slug.padEnd(18)} +${n}`);
  if (OPTS.dryRun) {
    for (const it of fresh.slice(0, 15)) console.log(`  e.g. [${it.category}] ${it.name}  Rs ${it.price.toLocaleString("en-PK")}`);
    process.exit(0);
  }

  let added = 0, stockRows = 0;
  for (let i = 0; i < fresh.length; i += 300) {
    const rows = fresh.slice(i, i + 300).map((it) => webProductRow(it, catIds!.get(it.category)!));
    const inserted = await db.insert(t.products).values(rows).onConflictDoNothing().returning({ id: t.products.id, reorderQty: t.products.reorderQty });
    added += inserted.length;
    stockRows += await addOpeningStock(inserted, "Web catalogue import", OPTS.stock);
  }
  console.log(`\nAdded ${added} products${OPTS.stock === 0 ? " without stock" : ` with opening stock (${stockRows} store rows)`}.`);
  if (added) console.log("Their photos are saved in your store the first time each one is viewed. To save them all now: download-images.sh (pnpm db:images).");

  if (OPTS.updatePrices) {
    let changed = 0;
    const known = [...bySku.keys()].filter((sku) => have.has(sku));
    for (let i = 0; i < known.length; i += 500) {
      const rows = await db.select({ id: t.products.id, sku: t.products.sku, salePrice: t.products.salePrice }).from(t.products)
        .where(and(inArray(t.products.sku, known.slice(i, i + 500)), like(t.products.sku, "W-%")));
      for (const r of rows) {
        const price = bySku.get(r.sku)!.price;
        if (price !== r.salePrice) {
          await db.update(t.products).set({ salePrice: price }).where(eq(t.products.id, r.id));
          changed++;
        }
      }
    }
    console.log(`Updated the price of ${changed} earlier-imported products.`);
  }
  if (OPTS.fixCategories) {
    // Earlier versions of the category rules filed some products in the wrong place (laptops under SSDs, for
    // one). Re-sort every product an earlier import added, using what the shops list today.
    const idToSlug = new Map([...catIds!].map(([slug, id]) => [id, slug]));
    const moved = new Map<string, number>();
    const known = [...bySku.keys()].filter((sku) => have.has(sku));
    for (let i = 0; i < known.length; i += 500) {
      const rows = await db.select({ id: t.products.id, sku: t.products.sku, categoryId: t.products.categoryId }).from(t.products)
        .where(and(inArray(t.products.sku, known.slice(i, i + 500)), like(t.products.sku, "W-%")));
      for (const r of rows) {
        const want = bySku.get(r.sku)!.category;
        const from = idToSlug.get(r.categoryId);
        if (!from || from === want || !catIds!.has(want)) continue;
        await db.update(t.products).set({ categoryId: catIds!.get(want)! }).where(eq(t.products.id, r.id));
        const key = `${from} -> ${want}`;
        moved.set(key, (moved.get(key) ?? 0) + 1);
      }
    }
    const total = [...moved.values()].reduce((a, b) => a + b, 0);
    console.log(`\nMoved ${total} earlier-imported products to the right category${total ? ":" : "."}`);
    for (const [k, n] of [...moved].sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(36)} ${n}`);
  }

  console.log("\nProducts in your shop now:");
  await printCategoryCounts();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
