/**
 * Shops the web importer (import-web.ts) reads. Only shops that publish an open product feed and whose
 * robots.txt allows it are listed; the importer checks robots.txt again on every run and skips a shop
 * that has since disallowed it.
 *
 * Add a shop: any WooCommerce shop (feed at /wp-json/wc/store/v1/products) or Shopify shop (feed at
 * /products.json) works. `scope` limits which of our categories its products may land in, so a PC shop's
 * "case fans" never end up next to ceiling fans.
 *   brandFromName  the shop puts its own name in Shopify's "vendor" field, so read the brand from the title
 *   useTags        the shop files products under tags (e.g. "LED TV") instead of a product type
 *   brand          a brand's own store: every product is this brand
 *
 * Checked in December 2026 and not included, and why:
 *  - Daraz: robots.txt disallows automated access to its catalogue.
 *  - AYS Online, PEL: show a bot check / block automated visitors.
 *  - Japan Electronics, Bismillah Electronics: their shop logo is printed on every product photo.
 *  - Umar Electronics: robots.txt disallows the feed's paging (?per_page=).
 *  - M&S Electronics: blocks requests to its product feed.
 *  - Springs: no open feed, and its robots.txt asks scrapers to stay away.
 *  - PriceOye, Shophive, Telemart, HomeShopping, iShopping, Tejar, Naheed, Metro, Carrefour, Dawlance,
 *    Orient, Haier, Samsung, TCL: custom or Magento sites with no open product feed.
 *  - JunaidTech, Wali's Tech, Gamerz (other Dhoondlai vendors): no open product feed / site offline.
 *  - MobileGeeks: its phone pages are spec sheets with no price and no stock.
 *  - Intag Laptops, NN Laptops: mostly imported used laptops.
 *  - Paklap, Mega, BnW Collections, W11Stop: custom sites with no open product feed.
 */
export interface WebSource {
  id: string;
  name: string;
  kind: "woocommerce" | "shopify";
  base: string;
  scope: "pc" | "home" | "all";
  brandFromName?: boolean;
  useTags?: boolean;
  brand?: string;
}

export const WEB_SOURCES: WebSource[] = [
  // Computer parts (two of these are shops Dhoondlai compares)
  { id: "techmatched", name: "TechMatched", kind: "woocommerce", base: "https://techmatched.pk", scope: "pc" },
  { id: "rbtechngames", name: "RB Tech N Games", kind: "woocommerce", base: "https://rbtechngames.com", scope: "pc" },
  { id: "buyerspk", name: "BuyersPK", kind: "shopify", base: "https://www.buyerspk.com", scope: "pc" },
  // TVs, phones, appliances
  { id: "surmawala", name: "Surmawala", kind: "shopify", base: "https://www.surmawala.pk", scope: "home", brandFromName: true, useTags: true },
  { id: "alfatah", name: "Al-Fatah Electronics", kind: "shopify", base: "https://alfatah.com.pk", scope: "home" },
  { id: "friendshome", name: "Friends Home", kind: "shopify", base: "https://friendshome.pk", scope: "home", useTags: true },
  { id: "powerhouse", name: "Powerhouse Express", kind: "shopify", base: "https://powerhouseexpress.com.pk", scope: "home" },
  // Phones (PTA approved, official warranty), TVs and home appliances: about 2,400 products
  { id: "mabdullah", name: "M Abdullah Electronics", kind: "shopify", base: "https://www.mabdullah.pk", scope: "home" },
  // Brand stores
  { id: "elite", name: "E-Lite Appliances", kind: "shopify", base: "https://e-lite.com.pk", scope: "home", useTags: true },
  { id: "gfc", name: "GFC Fans", kind: "shopify", base: "https://gfcfans.com", scope: "home" },
  { id: "royal", name: "Royal Fans", kind: "shopify", base: "https://royalfans.com", scope: "home", useTags: true },
  // Audio brand stores: earbuds, headphones, neckbands, speakers and soundbars
  { id: "audionic", name: "Audionic", kind: "shopify", base: "https://audionic.co", scope: "home", brand: "Audionic" },
  { id: "zero", name: "Zero Lifestyle", kind: "shopify", base: "https://zerolifestyle.co", scope: "home", brand: "Zero" },
];
