/**
 * Shops the web importer (import-web.ts) reads. Only shops that publish an open product feed and whose
 * robots.txt allows it are listed; the importer checks robots.txt again on every run and skips a shop
 * that has since disallowed it.
 *
 * Add a shop: any WooCommerce shop (feed at /wp-json/wc/store/v1/products) or Shopify shop (feed at
 * /products.json) works. `scope` limits which of our categories its products may land in, so a PC shop's
 * "case fans" never end up next to ceiling fans.
 *
 * Not included, and why:
 *  - Daraz: robots.txt disallows automated access to its catalogue.
 *  - Japan Electronics: every product photo carries the shop's own "JE" logo.
 *  - JunaidTech, Wali's Tech, Gamerz (other Dhoondlai vendors): no open product feed / site offline.
 */
export interface WebSource {
  id: string;
  name: string;
  kind: "woocommerce" | "shopify";
  base: string;
  scope: "pc" | "home" | "all";
}

export const WEB_SOURCES: WebSource[] = [
  { id: "techmatched", name: "TechMatched", kind: "woocommerce", base: "https://techmatched.pk", scope: "pc" },
  { id: "rbtechngames", name: "RB Tech N Games", kind: "woocommerce", base: "https://rbtechngames.com", scope: "pc" },
  { id: "buyerspk", name: "BuyersPK", kind: "shopify", base: "https://www.buyerspk.com", scope: "pc" },
  { id: "powerhouse", name: "Powerhouse Express", kind: "shopify", base: "https://powerhouseexpress.com.pk", scope: "home" },
];
