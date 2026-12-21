/**
 * Pure parts of the web importer: robots.txt rules and turning WooCommerce / Shopify feed JSON into WebItems.
 * No network or database access here, so it is covered by unit tests (test/web-import.test.ts).
 */
import { categorize, cleanName, detectBrand, isExcluded, type WebItem } from "./web-utils";
import type { WebSource } from "./web-sources";

export const USER_AGENT = "YourStoreCatalogImporter/1.0 (+https://github.com/JasonLong7891/store-platform)";
const UA_TOKEN = "yourstorecatalogimporter";

// ---------------------------------------------------------------- robots.txt

interface Rule { allow: boolean; pattern: string }

/** Rules that apply to us: the group naming our bot if there is one, else the "*" group. */
export function robotsRules(txt: string): Rule[] {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let current: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (key === "user-agent") {
      if (!lastWasAgent || !current) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (!current) continue;
      if (key === "allow" || key === "disallow") current.rules.push({ allow: key === "allow", pattern: value });
    }
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && UA_TOKEN.includes(a)));
  const chosen = mine.length ? mine : groups.filter((g) => g.agents.includes("*"));
  return chosen.flatMap((g) => g.rules);
}

function toRegex(pattern: string) {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern).split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

/** Google-style matching: the longest matching rule wins, Allow wins a tie, no rule means allowed. */
export function robotsAllows(txt: string, pathAndQuery: string) {
  let best: Rule | null = null;
  for (const r of robotsRules(txt)) {
    if (r.pattern === "") continue; // "Disallow:" with no value allows everything
    if (!toRegex(r.pattern).test(pathAndQuery)) continue;
    if (!best || r.pattern.length > best.pattern.length || (r.pattern.length === best.pattern.length && r.allow)) best = r;
  }
  return best ? best.allow : true;
}

// ---------------------------------------------------------------- feeds

export const wooFeedPath = (page: number) =>
  `/wp-json/wc/store/v1/products?per_page=100&page=${page}&_fields=id,name,permalink,prices,images,categories,is_in_stock,is_purchasable`;
export const shopifyFeedPath = (page: number) => `/products.json?limit=250&page=${page}`;

/** Why an item was dropped, for the import summary. */
export type SkipReason = "used or bundle" | "out of stock" | "no price" | "no photo" | "not a category we sell";

export interface ParsedFeed { items: WebItem[]; skipped: Partial<Record<SkipReason, number>> }

function finish(source: WebSource, raw: { name: string; vendor?: string | null; shopCategories: string[]; tags?: string[]; productType?: string | null; price: number; inStock: boolean; image?: string; url: string }[]): ParsedFeed {
  const items: WebItem[] = [];
  const skipped: ParsedFeed["skipped"] = {};
  const skip = (r: SkipReason) => { skipped[r] = (skipped[r] ?? 0) + 1; };
  for (const r of raw) {
    const name = cleanName(r.name);
    if (!name || isExcluded(name, [...r.shopCategories, ...(r.tags ?? [])])) { skip("used or bundle"); continue; }
    if (!r.inStock) { skip("out of stock"); continue; }
    if (!(r.price > 0)) { skip("no price"); continue; }
    if (!r.image || !/^https:\/\//.test(r.image)) { skip("no photo"); continue; }
    const category = categorize({ shopCategories: r.shopCategories, productType: r.productType, name }, source.scope);
    if (!category) { skip("not a category we sell"); continue; }
    items.push({ name, brand: detectBrand(name, r.vendor), category, price: Math.round(r.price), image: r.image, source: r.url });
  }
  return { items, skipped };
}

interface WooProduct {
  name?: string; permalink?: string; is_in_stock?: boolean; is_purchasable?: boolean;
  prices?: { price?: string; currency_minor_unit?: number; currency_code?: string };
  images?: { src?: string }[]; categories?: { name?: string; slug?: string }[];
}

/** WooCommerce Store API product list -> items. Prices come in minor units ("1600000" with minor unit 2 = Rs 16,000). */
export function parseWoo(json: unknown, source: WebSource): ParsedFeed {
  const list = Array.isArray(json) ? (json as WooProduct[]) : [];
  return finish(source, list.map((p) => {
    const minor = p.prices?.currency_minor_unit ?? 0;
    const price = Number(p.prices?.price ?? 0) / 10 ** minor;
    return {
      name: p.name ?? "", shopCategories: (p.categories ?? []).map((c) => c.name ?? c.slug ?? ""),
      price: p.prices?.currency_code && p.prices.currency_code !== "PKR" ? 0 : price,
      inStock: p.is_in_stock !== false && p.is_purchasable !== false,
      image: p.images?.[0]?.src, url: p.permalink ?? source.base,
    };
  }));
}

interface ShopifyProduct {
  title?: string; handle?: string; vendor?: string; product_type?: string; tags?: string[] | string;
  variants?: { price?: string; available?: boolean }[]; images?: { src?: string }[];
}

/** Shopify's image server resizes on request: 800px is plenty for the shop and much lighter than a 3000px original. */
export function shopifyImage(src?: string) {
  if (!src) return src;
  const url = src.replace(/^\/\//, "https://");
  if (!/^https:\/\/cdn\.shopify\.com\//.test(url) || /[?&]width=/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}width=800`;
}

/** Shopify /products.json -> items. Uses the cheapest available variant. */
export function parseShopify(json: unknown, source: WebSource): ParsedFeed {
  const list = ((json as { products?: ShopifyProduct[] })?.products ?? []);
  return finish(source, list.map((p) => {
    const available = (p.variants ?? []).filter((v) => v.available);
    const prices = available.map((v) => Number(v.price ?? 0)).filter((n) => n > 0);
    const tags = Array.isArray(p.tags) ? p.tags : (p.tags ?? "").split(",").map((s) => s.trim());
    return {
      // product_type is the shop's own category. Tags are noisy, so they only count where the shop files
      // products by tag (useTags); they always flag used stock.
      name: p.title ?? "", vendor: source.brand ?? (source.brandFromName ? null : p.vendor),
      productType: p.product_type && p.product_type !== "-" ? p.product_type : null,
      shopCategories: source.useTags ? tags.filter((t) => !/^(sale|new|offer|popular|high|online|non-sda|\d+% ?sale|new-sale|brand_.*|erp_.*)$/i.test(t)) : [], tags,
      price: prices.length ? Math.min(...prices) : 0, inStock: available.length > 0,
      image: shopifyImage(p.images?.[0]?.src), url: `${source.base}/products/${p.handle ?? ""}`,
    };
  }));
}
