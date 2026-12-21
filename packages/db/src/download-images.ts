/**
 * Downloads every product photo into the store's own database, so the shop never depends on other websites
 * to show them (photos are also downloaded automatically the first time someone views them; this just does
 * it all now and reports what failed). Products without a photo get one found on their shop page.
 *
 *   pnpm db:images            download photos that aren't saved yet
 *   pnpm db:images --retry    also retry photos that failed before
 */
import { and, eq, isNull, like, sql } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { cachedMedia, productPhoto } from "./media";
import { allStaticMedia } from "@store/ui/media";

const force = process.argv.includes("--retry");
const CONCURRENCY = 4;

async function pool<T>(items: T[], work: (item: T) => Promise<void>) {
  let next = 0, done = 0;
  const tick = () => { done++; if (done % 10 === 0 || done === items.length) process.stdout.write(`\r  ${done}/${items.length}`); };
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) { const item = items[next++]; await work(item); tick(); }
  }));
  process.stdout.write("\n");
}

const host = (u: string) => { try { return new URL(u.replace(/^page:/, "")).host; } catch { return "?"; } };

async function main() {
  // Built-in photos (original products, category tiles, banners) and photos of products added from shops.
  const statics = [...allStaticMedia()];
  const web = await db.select({ sku: t.products.sku }).from(t.products).where(and(eq(t.products.isActive, true), like(t.products.sku, "W-%")));
  const saved = new Set((await db.select({ url: t.media.url }).from(t.media).where(sql`${t.media.bytes} is not null`)).map((r) => r.url));

  const staticTodo = statics.filter((u) => !saved.has(u));
  console.log(`Built-in photos: ${statics.length} (${statics.length - staticTodo.length} already saved)`);
  let ok = 0, failed = 0;
  await pool(staticTodo, async (u) => { (await cachedMedia(u, { force })) ? ok++ : failed++; });

  const productsTodo = force ? web : (await db.select({ sku: t.products.sku }).from(t.products)
    .leftJoin(t.media, eq(t.media.url, t.products.image))
    .where(and(eq(t.products.isActive, true), like(t.products.sku, "W-%"), isNull(t.media.bytes))));
  console.log(`Products from other shops: ${web.length} (${web.length - productsTodo.length} photos already saved)`);
  await pool(productsTodo, async ({ sku }) => { (await productPhoto(sku, { force })) ? ok++ : failed++; });

  console.log(`\nSaved ${ok} photos${failed ? `, ${failed} could not be downloaded` : ""}.`);
  const [{ n, bytes }] = await db.select({ n: sql<number>`count(*)`.mapWith(Number), bytes: sql<number>`coalesce(sum(${t.media.size}), 0)`.mapWith(Number) })
    .from(t.media).where(sql`${t.media.bytes} is not null`);
  console.log(`The store now keeps ${n} photos (${(bytes / 1024 / 1024).toFixed(1)} MB) in its database.`);

  if (failed) {
    const bad = await db.select({ url: t.media.url, error: t.media.error }).from(t.media).where(isNull(t.media.bytes));
    const byHost = new Map<string, { n: number; error: string }>();
    for (const b of bad) {
      const h = host(b.url);
      byHost.set(h, { n: (byHost.get(h)?.n ?? 0) + 1, error: b.error ?? "" });
    }
    console.log("Failed downloads by website (these products show their category icon instead):");
    for (const [h, v] of [...byHost].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${h.padEnd(40)} ${String(v.n).padStart(4)}  e.g. ${v.error}`);
    console.log("Run again later with --retry; a website that blocks every download may only allow visitors from Pakistan.");
  }
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
