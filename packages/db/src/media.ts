/**
 * The store's own copy of product photos. A photo is downloaded from the shop it came from the first time
 * someone views it (or ahead of time with `pnpm db:images`), saved in the `media` table and served by the
 * store at /img. Products added without a photo get one found on their shop page, and that photo URL is
 * saved on the product.
 */
import { eq, sql } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { shopifyImage } from "./web-import-lib";

const UA = "Mozilla/5.0 (compatible; YourStorePhotoCache/1.0; +https://github.com/JasonLong7891/store-platform)";
const MAX_BYTES = 10 * 1024 * 1024;
const RETRY_AFTER_MS = 24 * 3600 * 1000;

export interface MediaFile { bytes: Buffer; contentType: string }

const isHttp = (s?: string | null): s is string => !!s && /^https?:\/\//i.test(s);

/** Public http(s) addresses only, so a bad URL in the catalogue can't reach machines on the local network. */
export function allowedUrl(u: string) {
  let url: URL;
  try { url = new URL(u); } catch { return false; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (process.env.MEDIA_ALLOW_PRIVATE === "1") return true;
  const h = url.hostname.toLowerCase();
  return !(h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local") || h === "[::1]" || h === "0.0.0.0"
    || /^(127|10|0)\.\d+\.\d+\.\d+$/.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    || /^\[?(fc|fd|fe80)/.test(h) || h === "db");
}

async function fetchLimited(url: string, accept: string, limit: number) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, redirect: "follow", signal: AbortSignal.timeout(20_000) });
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!res.ok) return { status: res.status, type, error: `HTTP ${res.status}` };
  if (Number(res.headers.get("content-length") ?? 0) > limit) return { status: res.status, type, error: "too large" };
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > limit) return { status: res.status, type, error: "too large" };
  return { status: res.status, type, bytes };
}

/** Image type from the file's first bytes, for servers that send a wrong or missing content type. */
function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(4, 12).toString().startsWith("ftypavi")) return "image/avif";
  if (b.subarray(0, 3).toString() === "GIF") return "image/gif";
  if (/^\s*(<\?xml|<svg)/.test(b.subarray(0, 100).toString())) return "image/svg+xml";
  return null;
}

/**
 * The stored copy of a photo, downloading it first if needed. Returns null if it can't be downloaded
 * (a failure is remembered for a day so a broken link isn't retried on every page view).
 */
export async function cachedMedia(url: string, opts: { force?: boolean } = {}): Promise<MediaFile | null> {
  const [row] = await db.select().from(t.media).where(eq(t.media.url, url));
  if (row?.bytes) return { bytes: row.bytes, contentType: row.contentType ?? "image/jpeg" };
  if (row && !opts.force && Date.now() - row.fetchedAt.getTime() < RETRY_AFTER_MS) return null;
  if (!allowedUrl(url)) return null;
  let status = 0, error: string | null = null, bytes: Buffer | null = null, contentType: string | null = null;
  try {
    const r = await fetchLimited(url, "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8", MAX_BYTES);
    status = r.status;
    if (r.bytes) {
      const kind = sniff(r.bytes) ?? (r.type.startsWith("image/") ? r.type : null);
      if (kind) { bytes = r.bytes; contentType = kind; } else error = `not an image (${r.type || "unknown type"})`;
    } else error = r.error ?? "download failed";
  } catch (e) {
    error = (e as Error).name === "TimeoutError" ? "timed out" : (e as Error).message.slice(0, 200);
  }
  const values = { url, contentType, bytes, size: bytes?.length ?? 0, status, error, fetchedAt: new Date() };
  await db.insert(t.media).values(values).onConflictDoUpdate({ target: t.media.url, set: values });
  return bytes && contentType ? { bytes, contentType } : null;
}

const META = [
  /<meta[^>]+(?:property|name)=["']og:image(?::secure_url)?["'][^>]*content=["']([^"']+)["']/i,
  /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']og:image(?::secure_url)?["']/i,
  /<meta[^>]+(?:property|name)=["']twitter:image(?::src)?["'][^>]*content=["']([^"']+)["']/i,
  /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']twitter:image(?::src)?["']/i,
  /"image"\s*:\s*\[?\s*"(https?:[^"]+)"/i,
];

/** The main photo on a product's shop page: Shopify's product JSON first, then the page's share image. */
export async function findPhotoOnPage(pageUrl: string): Promise<string | null> {
  if (!allowedUrl(pageUrl)) return null;
  const url = new URL(pageUrl);
  try {
    if (/\/products\/[^/]+\/?$/.test(url.pathname)) {
      const json = await fetchLimited(`${url.origin}${url.pathname.replace(/\/$/, "")}.json`, "application/json", 3_000_000);
      if (json.bytes && json.type.includes("json")) {
        const p = JSON.parse(json.bytes.toString("utf8"))?.product;
        const src = p?.image?.src ?? p?.images?.[0]?.src;
        if (src) return shopifyImage(src) ?? null;
      }
    }
    const page = await fetchLimited(pageUrl, "text/html,application/xhtml+xml", 4_000_000);
    if (!page.bytes) return null;
    const html = page.bytes.toString("utf8");
    for (const re of META) {
      const m = html.match(re);
      if (m?.[1]) {
        const found = new URL(m[1].replace(/&amp;/g, "&"), pageUrl).toString();
        return found.includes("cdn.shopify.com") ? shopifyImage(found) ?? found : found;
      }
    }
  } catch {
    /* unreachable page: no photo */
  }
  return null;
}

/**
 * Main photo of a catalogue product by SKU. Uses the product's photo URL; if it has none, or that photo
 * can't be downloaded, looks for one on the product's shop page and saves that URL on the product.
 */
export async function productPhoto(sku: string, opts: { force?: boolean } = {}): Promise<MediaFile | null> {
  const [p] = await db.select({ id: t.products.id, image: t.products.image, sourceUrl: t.products.sourceUrl })
    .from(t.products).where(eq(t.products.sku, sku));
  if (!p) return null;
  if (isHttp(p.image)) {
    const file = await cachedMedia(p.image, opts);
    if (file || !p.sourceUrl) return file;
  }
  if (!p.sourceUrl) return null;
  // Remember a failed search too, so a page without a photo isn't fetched on every view.
  const key = `page:${p.sourceUrl}`;
  const [miss] = await db.select({ at: t.media.fetchedAt }).from(t.media).where(eq(t.media.url, key));
  if (miss && !opts.force && Date.now() - miss.at.getTime() < RETRY_AFTER_MS) return null;
  const found = await findPhotoOnPage(p.sourceUrl);
  if (!found || found === p.image) {
    const values = { url: key, status: 0, error: found ? "page photo also failed" : "no photo on page", fetchedAt: new Date() };
    await db.insert(t.media).values(values).onConflictDoUpdate({ target: t.media.url, set: values });
    return null;
  }
  await db.update(t.products).set({ image: found }).where(eq(t.products.id, p.id));
  return cachedMedia(found, opts);
}

/** True if this URL is a catalogue product's photo (the /img route serves only those and the built-in photos). */
export async function isCatalogueImage(url: string) {
  const [r] = await db.select({ one: sql`1` }).from(t.products).where(eq(t.products.image, url)).limit(1);
  return !!r;
}
