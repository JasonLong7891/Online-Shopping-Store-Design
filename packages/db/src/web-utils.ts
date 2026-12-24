/**
 * Helpers shared by the bundled web catalogue (catalog-web.ts) and the web importer (import-web.ts):
 * stable SKUs, clean names, brand detection, category rules and spec extraction from product names.
 * Pure functions with no database access, so they are easy to test.
 */
import { slugify } from "./catalog";

/** A product collected from a retailer, before it becomes a database row. */
export interface WebItem {
  name: string;
  brand: string;
  /** Our category slug (a leaf category, never "computer-parts" itself). */
  category: string;
  /** Retailer price in rupees. */
  price: number;
  /** Main photo URL. */
  image: string;
  /** Retailer product page. */
  source: string;
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', trade: "", reg: "" };

/** Decode HTML entities (&#8211; &amp; ...) that WooCommerce leaves in product names. */
export function decodeEntities(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

/** Tidy a retailer's product title: decode entities, drop SEO tails like "Price in Pakistan", unify dashes and spaces. */
export function cleanName(raw: string) {
  return decodeEntities(raw)
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[™®]/g, "")
    .replace(/\s*[-|,]?\s*(best\s+)?price\s+in\s+pakistan.*$/i, "")
    .replace(/\s*[-|]\s*(buy\s+online|techmatched|rb\s*tech.*)$/i, "")
    .replace(/\s+/g, " ")
    .replace(/\s+-\s*$/, "")
    .trim();
}

/** Key used to spot the same product at two retailers. */
export function nameKey(name: string) {
  return cleanName(name).toLowerCase()
    .replace(/\b(new|original|official|warranty|with box|box pack|graphics card|gaming|desktop|processor|motherboard)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

/** FNV-1a hash, so a product always gets the same SKU no matter which import found it first. */
function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** Stable SKU for a collected product, e.g. "W-1x9k2p0". */
export function webSku(name: string) {
  return `W-${fnv1a(nameKey(name)).toString(36).padStart(7, "0")}`;
}

/** Unique, readable URL slug. The SKU tail keeps two near-identical titles apart. */
export function webSlug(name: string, sku: string) {
  return `${slugify(cleanName(name)).slice(0, 80).replace(/-$/, "")}-${sku.slice(2).toLowerCase()}`;
}

// ---------------------------------------------------------------- brands

const BRANDS = [
  "AMD", "Intel", "Nvidia", "MSI", "Gigabyte", "Aorus", "ASUS", "ASRock", "Zotac", "PNY", "Sapphire", "XFX", "PowerColor", "Palit", "Inno3D", "Colorful",
  "Corsair", "XPG", "ADATA", "Lexar", "Kingston", "HyperX", "Samsung", "Western Digital", "WD", "Seagate", "Crucial", "Hiksemi", "Apacer", "TeamGroup", "T-Force", "G.Skill", "Patriot",
  "Thermalright", "ID-Cooling", "DeepCool", "Cooler Master", "Lian Li", "NZXT", "Arctic", "Noctua", "be quiet!", "Super Flower", "Seasonic", "Thermaltake", "Antec", "FSP", "Gamdias", "Montech",
  "Thunder", "Boost", "Ease", "Sonic", "AMS", "Darkflash", "KTC", "Dell", "HP", "Lenovo", "Acer", "LG", "ViewSonic", "BenQ", "AOC", "Philips", "Xiaomi", "Huawei",
  "Fantech", "Attack Shark", "Aula", "Logitech", "Razer", "Redragon", "SteelSeries", "Glorious", "Royal Kludge", "Bloody", "A4Tech", "Rapoo", "Ugreen", "Baseus", "Anker", "Audionic", "Zero", "Ronin", "Nokia",
  "Haier", "Gree", "Dawlance", "Orient", "PEL", "Kenwood", "Candy", "Homage", "Denx", "Sogo", "Itel", "Crown", "Sencor", "Braun", "Geepas", "Tamoor", "Khurshid", "Nasgas", "Forno", "BinBazz", "E-Lite", "Boss", "Haley", "Nobel", "Kenstar", "Inverex", "TCL", "Changhong Ruba", "EcoStar", "Panasonic", "Sony", "Midea", "Super Asia", "Anex", "Gaba National", "National", "Westpoint", "Black+Decker", "Pak Fan", "GFC", "Royal", "Younas", "Lahore Fan", "Infinix", "Tecno", "Vivo", "Oppo", "Realme", "Apple", "Nothing", "Honor", "Motorola",
];
const BRAND_BY_KEY = new Map(BRANDS.map((b) => [b.toLowerCase().replace(/[^a-z0-9]/g, ""), b]));

/** Brand from the vendor field when the shop has one (Shopify), else from the first words of the name. */
export function detectBrand(name: string, vendor?: string | null) {
  const v = vendor?.trim();
  if (v && !/^(default|unknown|n\/?a|none|vendor)$/i.test(v) && v.length <= 30) {
    const known = BRAND_BY_KEY.get(v.toLowerCase().replace(/[^a-z0-9]/g, ""));
    return known ?? v.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  const words = cleanName(name).split(/\s+/);
  for (const n of [3, 2, 1]) {
    const key = words.slice(0, n).join("").toLowerCase().replace(/[^a-z0-9]/g, "");
    const hit = BRAND_BY_KEY.get(key);
    if (hit) return hit === "WD" ? "Western Digital" : hit === "Aorus" ? "Gigabyte" : hit;
  }
  return (words[0] ?? "Generic").replace(/^\w/, (c) => c.toUpperCase());
}

// ---------------------------------------------------------------- categories

/**
 * Rules that place a retailer product in one of our categories. Each rule is tested against the shop's own
 * category names / product type first, then against the product title. First match wins, so the order matters.
 * `pc` rules apply to computer shops, `home` rules to appliance shops.
 */
export const CATEGORY_RULES: { slug: string; scope: "pc" | "home" | "any"; test: RegExp; not?: RegExp }[] = [
  // Laptop titles list their RAM and SSD ("8GB RAM 512GB SSD Laptop"), so an accessory is only one named as such:
  // "Laptop RAM", "Laptop Bag", "SSD for laptops", "SO-DIMM", a cooling pad or a docking station.
  { slug: "laptops", scope: "any", test: /\b(laptops?|notebooks?|macbook|chromebook)\b/i, not: /\b(laptops?|notebooks?|macbooks?)[- ](bags?|sleeves?|backpacks?|stands?|cool(ers?|ing)|chargers?|adapters?|batter(y|ies)|keyboards?|ram|memory|ssd|screens?|skins?|tables?|locks?|fans?|desks?|covers?|cases?|lcd|hinges?)\b|\b(bags?|sleeves?|backpacks?|stands?|cooling pads?|chargers?|adapters?|batter(y|ies)|keyboards?|mouse|skins?|ram|ssd|memory|covers?)\b[^|]*\bfor (laptops?|notebooks?|macbooks?)\b|\b(so-?dimm|cooling pad|docking station|notebook paper|spiral notebook)\b/i },
  { slug: "processors", scope: "pc", test: /\b(processors?|cpus?|ryzen [3579]|core i[3579]|core ultra)\b/i, not: /\b(cooler|cooling|fan|thermal paste|motherboard|laptop|pc build|gaming pc|bundle|combo)\b/i },
  { slug: "graphics-cards", scope: "pc", test: /\b(graphics? cards?|gpus?|geforce|radeon rx|rtx \d{4}|gtx \d{3,4}|arc [ab]\d{3})\b/i, not: /\b(holder|bracket|riser|support|laptop|pc build|gaming pc|cable)\b/i },
  { slug: "motherboards", scope: "pc", test: /\b(motherboards?|mainboard|[abhxz]\d{3}m?[- ]?(e|a|m|i|p|pro|plus|gaming|aorus|tuf|max)?\b.*(wifi|ddr[45]|atx|itx))/i, not: /\b(laptop|pc build|gaming pc|bundle|combo)\b/i },
  { slug: "memory", scope: "pc", test: /\b(ram|ddr[345]|memory|dimm)\b/i, not: /\b(card reader|sd card|micro ?sd|usb|flash|pendrive|graphics|gpu|laptop(?! memory)|ssd)\b/i },
  { slug: "storage", scope: "pc", test: /\b(ssd|nvme|m\.2|hard (disk|drive)|hdd|sata ssd|solid state)\b/i, not: /\b(enclosure|caddy|heatsink|card reader|external case|adapter)\b/i },
  { slug: "power-supplies", scope: "pc", test: /\b(power supply|psu|80 ?\+|80 plus)\b/i, not: /\b(ups|inverter|solar|cable|adapter|extension)\b/i },
  { slug: "cpu-coolers", scope: "pc", test: /\b(cpu coolers?|air coolers?|aio|liquid cool(er|ing)|tower cooler)\b/i, not: /\b(thermal paste|pad|laptop|case fans?)\b/i },
  { slug: "pc-cases", scope: "pc", test: /\b(pc cases?|gaming cases?|casings?|chassis|mid[- ]tower|full[- ]tower|computer case)\b/i, not: /\b(fan|hub|strip|stand|bag)\b/i },
  { slug: "monitors", scope: "pc", test: /\b(monitors?|display)\b/i, not: /\b(arm|stand|mount|bracket|light ?bar|cable|cleaner|headphones?)\b/i },
  { slug: "keyboards-mice", scope: "pc", test: /\b(keyboards?|mouse|mice|keycaps?)\b/i, not: /\b(mouse ?pad|mousepad|desk ?mat|wrist|bungee|cable|stand)\b/i },
  { slug: "audio", scope: "any", test: /\b(headphones?|headsets?|earbuds|earphones?|soundbars?|speakers?|home theat(er|re)|tws|true wireless|neckbands?|airbuds?|airdots|airpods|handsfree|bt headphones?)\b/i, not: /\b(stand|hanger|holder|cable|adapter|cover|case)\b/i },
  { slug: "televisions", scope: "home", test: /\b(led tvs?|smart tvs?|google tv|android tv|televisions?|qled|uhd tv|\d{2}["”″]? ?(inch(es)?)? (led|uhd|qled|oled|smart))\b/i, not: /\b(mount|bracket|stand|remote|box|stick|cable|cover)\b/i },
  { slug: "mobile-phones", scope: "home", test: /\b(mobile phones?|smartphones?|android phones?|feature phones?|featured phones?|iphones? \d+|(infinix|tecno|itel|vivo|oppo|realme|redmi|honor|nokia|motorola|samsung galaxy)\b.*\b\d+\s?gb)\b/i, not: /\b(cover|case|charger|cable|holder|protector|tv|tablet|tab|watch|buds|earbuds|power bank)\b/i },
  // ---- Solar. Checked before ACs and fridges, which are also called "inverter" (a DC inverter AC is not a solar inverter).
  { slug: "solar-panels", scope: "home", test: /\b(solar panels?|solar modules?|pv modules?|photovoltaic)\b|\b(mono(crystalline)?|n-?type|p-?type|bifacial|topcon|perc)\b.*\b\d{3}\s?w\b|\b\d{3}\s?w\b.*\b(mono(crystalline)?|bifacial|n-?type|topcon)\b/i, not: /\b(lights?|lamps?|street|fans?|chargers?|power banks?|cameras?|bulbs?|garden|torch|generators?|controllers?|inverters?|batter(y|ies)|kits?|system|brush|cleaning|stands?|mounts?|brackets?|cables?|connectors?|mc4|water pump)\b/i },
  { slug: "solar-inverters", scope: "home", test: /\b(solar|hybrid|on[- ]?grid|off[- ]?grid|grid[- ]?tie|pv|mppt)\b.{0,40}\binverters?\b|\binverters?\b.{0,40}\b(solar|hybrid|on[- ]?grid|off[- ]?grid|grid[- ]?tie|mppt|pv)\b/i, not: /\b(ac|air condition\w*|refrigerators?|fridge|freezer|split|ton|fans?|washing|microwave|compressor|cooler)\b/i },
  { slug: "solar-batteries", scope: "home", test: /\b(lithium|lifepo4|li-?ion|tubular|deep[- ]cycle|solar)\b.{0,40}\bbatter(y|ies)\b|\bbatter(y|ies)\b.{0,40}\b(lithium|lifepo4|\d+(\.\d+)?\s?kwh|\d{3}\s?ah)\b|\bluna ?2000\b|\bpowerwall\b/i, not: /\b(laptop|phone|mobile|watch|remote|aaa?|power ?bank|car|bike|motorcycle|charger|tester|button|camera|drone|scooter|vacuum|toy|torch|cell phone)\b/i },
  { slug: "air-conditioners", scope: "home", test: /\b(air conditioners?|split ac|inverter ac|window ac|portable ac|\d(\.\d)? ton)\b/i, not: /\b(stabili[sz]er|stand|bracket|remote|pipe|gas|cleaner|clamp)\b/i },
  { slug: "refrigerators", scope: "home", test: /\b(refrigerators?|fridge|freezers?)\b/i, not: /\b(water dispenser|stabili[sz]er|stand|mat)\b/i },
  { slug: "washing-machines", scope: "home", test: /\b(washing machines?|washer|dryer|twin tub|top load|front load)\b/i, not: /\b(cover|stand|pipe|dishwasher)\b/i },
  { slug: "fans", scope: "home", test: /\b(ceiling fans?|pedestal fans?|bracket fans?|floor fans?|table fans?|exhaust fans?|ac-?dc fans?|inverter fans?|stand fans?|wall fans?|tower fans?|rechargeable fans?|velocity fans?|electric fans?|solar (charging )?fans?|charging fans?|air circulators?)\b/i, not: /\b(regulator|capacitor|blade|motor)\b/i },
  { slug: "kitchen", scope: "home", test: /\b(microwave|oven|air fryer|blender|juicer|kettle|food processor|chopper|mixer|toaster|sandwich maker|grill|coffee|cooktops?|hobs?|water dispenser|dishwasher|rice cooker|hand blender|mincer|pressure cooker|slow cooker|multi cooker|kitchen robot)\b/i, not: /\b(stand|cover|stabili[sz]er|tray|plate)\b/i },
  { slug: "small-appliances", scope: "home", test: /\b(iron|garment steamer|vacuum|geysers?|heaters?|air purifier|hair dryer|straightener|trimmer|shaver|water heater|room cooler|air cooler)\b/i, not: /\b(stand|board|bag|filter|element|thermostat)\b/i },
];

/** Our category for a retailer product, or null when it isn't something we sell (cables, chairs, solar panels...). */
export function categorize(info: { shopCategories?: string[]; productType?: string | null; name: string }, scope: "pc" | "home" | "all") {
  const rules = CATEGORY_RULES.filter((r) => scope === "all" || r.scope === "any" || r.scope === scope);
  const name = cleanName(info.name);
  const shop = [...(info.shopCategories ?? []), info.productType ?? ""].filter(Boolean).map(decodeEntities).join(" | ");
  const match = (text: string) => rules.find((r) => r.test.test(text) && !(r.not && r.not.test(name)))?.slug ?? null;
  // The shop's own category is usually the best signal, but only trust it when the title doesn't clearly disagree.
  const byShop = shop ? match(shop) : null;
  const byName = match(name);
  if (byShop && byName && byShop !== byName && rules.find((r) => r.slug === byName)!.test.test(name) && !rules.find((r) => r.slug === byShop)!.test.test(name)) return byName;
  return byShop ?? byName;
}

/** Things we never import: used, refurbished or open-box stock, bundles, prebuilt PCs, software keys and services. */
export function isExcluded(name: string, shopCategories: string[] = []) {
  if (/\b(used|refurb(ished)?|open[- ]?box|pre[- ]?owned|second[- ]hand|b[- ]grade)\b/i.test(`${name} | ${shopCategories.join(" | ")}`)) return true;
  return /\b(bundle|combo|deal pack|gaming pc|pc build|prebuilt|pre-built|gift card|voucher|installation charges|warranty extension|extended warranty)\b/i.test(name)
    || /\s\+\s/.test(name) // "AC + stabiliser", "Sandwich maker + kettle": two products sold together
    || /\bwindows\b.*\bkeys?\b|\bkeys?\b.*\bwindows\b|\boffice 20\d\d\b|\blicen[cs]e\b/i.test(name);
}

// ---------------------------------------------------------------- specs from names

const first = (s: string, re: RegExp) => s.match(re)?.[1];

const SOCKET: [RegExp, string][] = [
  [/\b(a320|b350|x370|b450|x470|a520|b550|x570)m?\b/i, "AM4"],
  [/\b(a620|b650e?|x670e?|b840|b850|x870e?)m?\b/i, "AM5"],
  [/\b(h610|b660|h670|z690|b760|z790)m?\b/i, "LGA1700"],
  [/\b(b860|h810|z890)m?\b/i, "LGA1851"],
];

/** Compare-table friendly specs pulled from the product name. Only what the name actually says. */
export function deriveSpecs(rawName: string, category: string): Record<string, string> {
  const n = cleanName(rawName);
  const s: Record<string, string> = {};
  const set = (k: string, v?: string | null) => { if (v) s[k] = v; };
  const gb = first(n, /\b(\d+\s?(?:GB|TB))\b(?!\s*\/)/i)?.replace(/\s/g, "").toUpperCase();
  switch (category) {
    case "processors": {
      const ryzen = n.match(/ryzen\s+([3579])\s+(\d{4}[a-z0-9]*)/i);
      const intel = n.match(/(?:core\s+)?i([3579])[- ](\d{4,5}[a-z]*)/i);
      const ultra = n.match(/core\s+ultra\s+([579])\s+(\d{3}[a-z]*)/i);
      if (ryzen) {
        set("Model", `Ryzen ${ryzen[1]} ${ryzen[2].toUpperCase()}`);
        const gen = Number(ryzen[2][0]);
        set("Socket", gen >= 7 ? "AM5" : "AM4");
      } else if (ultra) {
        set("Model", `Core Ultra ${ultra[1]} ${ultra[2].toUpperCase()}`);
        set("Socket", "LGA1851");
      } else if (intel) {
        set("Model", `Core i${intel[1]}-${intel[2].toUpperCase()}`);
        set("Socket", Number(intel[2].slice(0, 2)) >= 12 ? "LGA1700" : "LGA1200");
      }
      set("Cores", first(n, /(\d+)\s*(?:c\/|cores?)/i)?.concat(" cores"));
      set("Graphics", /\b\d{4}g\b|vega|radeon/i.test(n) ? "Built-in graphics" : /\b(?:i[3579]-)?\d{4,5}k?f\b/i.test(n) ? "Needs a graphics card" : undefined);
      set("Packaging", /\btray\b/i.test(n) ? "Tray (chip only)" : /\bbox(ed)?\b/i.test(n) ? "Box with cooler" : undefined);
      break;
    }
    case "graphics-cards": {
      set("GPU", first(n, /\b((?:rtx|gtx)\s?\d{4}(?:\s?ti)?(?:\s?super)?|rx\s?\d{4}(?:\s?xt)?|arc\s?[ab]\d{3})\b/i)?.toUpperCase().replace(/\s+/g, " ").replace(/ TI\b/, " Ti").replace(/ SUPER\b/, " Super"));
      set("Memory", gb);
      set("Memory type", first(n, /\b(gddr\d+x?)\b/i)?.toUpperCase());
      set("Cooling", /triple|trio|3x|astral|gaming oc/i.test(n) ? "Triple fan" : /dual|twin|2x/i.test(n) ? "Dual fan" : undefined);
      break;
    }
    case "motherboards": {
      const chip = first(n, /\b([abhxz]\d{3}e?)m?\b/i)?.toUpperCase();
      set("Chipset", chip);
      set("Socket", SOCKET.find(([re]) => re.test(n))?.[1]);
      set("Memory", first(n, /\b(ddr[45])\b/i)?.toUpperCase());
      set("Size", /\b(e-?atx)\b/i.test(n) ? "E-ATX" : /\b(itx)\b/i.test(n) ? "Mini-ITX" : /\b[abhxz]\d{3}m\b|m-?atx|micro/i.test(n) ? "Micro-ATX" : /\batx\b/i.test(n) ? "ATX" : undefined);
      set("Wi-Fi", /wi-?fi/i.test(n) ? "Built-in" : undefined);
      break;
    }
    case "memory": {
      set("Capacity", first(n, /\b(\d+\s?GB(?:\s*\(\s*\d+\s?x\s?\d+\s?GB\s*\))?)/i)?.replace(/\s+/g, " "));
      set("Type", first(n, /\b(ddr[345])\b/i)?.toUpperCase());
      set("Speed", first(n, /\b(\d{4})\s?mhz\b/i)?.concat(" MHz"));
      set("For", /so-?dimm|laptop|notebook/i.test(n) ? "Laptops (SO-DIMM)" : "Desktops");
      set("Lighting", /\brgb\b/i.test(n) ? "RGB" : undefined);
      break;
    }
    case "storage": {
      set("Capacity", gb);
      set("Interface", /gen\s?5/i.test(n) ? "PCIe Gen 5 NVMe" : /gen\s?4|pcie\s?4|pcle\s?4/i.test(n) ? "PCIe Gen 4 NVMe" : /gen\s?3/i.test(n) ? "PCIe Gen 3 NVMe" : /nvme/i.test(n) ? "NVMe" : /sata/i.test(n) ? "SATA" : /hard (disk|drive)|hdd/i.test(n) ? "Hard drive" : undefined);
      set("Form factor", /m\.2|2280/i.test(n) ? "M.2 2280" : /2\.5/.test(n) ? "2.5 inch" : undefined);
      break;
    }
    case "power-supplies": {
      set("Wattage", first(n, /\b(\d{3,4})\s?w\b/i)?.concat("W"));
      set("Efficiency", first(n, /\b80\s?(?:\+|plus)\s?(white|bronze|silver|gold|platinum|titanium)\b/i)?.replace(/^\w/, (c) => `80 Plus ${c.toUpperCase()}`));
      set("Modular", /fully modular/i.test(n) ? "Fully modular" : /semi[- ]modular/i.test(n) ? "Semi modular" : undefined);
      break;
    }
    case "pc-cases": {
      set("Size", /\be-?atx\b/i.test(n) ? "E-ATX" : /mid[- ]tower/i.test(n) ? "Mid tower ATX" : /\batx\b/i.test(n) ? "ATX" : /m-?atx|micro/i.test(n) ? "Micro-ATX" : undefined);
      set("Lighting", /\bargb\b/i.test(n) ? "ARGB" : /\brgb\b/i.test(n) ? "RGB" : undefined);
      set("Colour", first(n, /\b(white|black|pink|grey|gray)\b/i)?.replace(/^\w/, (c) => c.toUpperCase()));
      break;
    }
    case "cpu-coolers": {
      const aio = /aio|liquid/i.test(n);
      set("Type", aio ? `Liquid AIO ${first(n, /\b(\d{3})\s?mm\b/i) ? `${first(n, /\b(\d{3})\s?mm\b/i)}mm` : first(n, /\b(120|240|280|360|420)\b/) ? `${first(n, /\b(120|240|280|360|420)\b/)}mm` : ""}`.trim() : "Air cooler");
      set("Fans", /dual fan|dw\b/i.test(n) ? "Dual fan" : undefined);
      set("Lighting", /\bargb\b/i.test(n) ? "ARGB" : undefined);
      break;
    }
    case "monitors": {
      set("Screen", first(n, /\b(\d{2}(?:\.\d)?)\s?(?:-?\s?inch|["”])/i)?.concat(" inch"));
      set("Resolution", /\b4k|uhd|2160p\b/i.test(n) ? "4K UHD" : /\b(qhd|wqhd|2k|1440p)\b/i.test(n) ? "QHD 1440p" : /\b(fhd|1080p)\b/i.test(n) ? "Full HD 1080p" : undefined);
      set("Refresh rate", first(n, /\b(\d{2,3})\s?hz\b/i)?.concat(" Hz"));
      set("Panel", /\boled\b/i.test(n) ? "OLED" : /mini ?led/i.test(n) ? "Mini LED" : /\bips\b/i.test(n) ? "IPS" : /\bva\b/i.test(n) ? "VA" : undefined);
      set("Curved", /curved/i.test(n) ? "Yes" : undefined);
      break;
    }
    case "keyboards-mice": {
      const mouse = /\b(mouse|mice)\b/i.test(n);
      set("Type", mouse ? "Mouse" : "Keyboard");
      set("Connection", /wireless|tri-?mode|2\.4g|bluetooth/i.test(n) ? "Wireless" : /wired/i.test(n) ? "Wired" : undefined);
      if (!mouse) set("Switches", /hall effect|\bhe\b/i.test(n) ? "Hall effect (magnetic)" : /mechanical/i.test(n) ? "Mechanical" : undefined);
      set("Layout", /\btkl\b|\b8[0-9]\b/i.test(n) && !mouse ? "TKL (no number pad)" : /\b6[0-9]\b|mini ?60/i.test(n) && !mouse ? "60% compact" : undefined);
      set("Lighting", /\brgb\b/i.test(n) ? "RGB" : undefined);
      break;
    }
    case "air-conditioners": {
      set("Capacity", first(n, /\b(\d(?:\.\d)?)\s?ton\b/i)?.concat(" ton"));
      set("Type", /inverter/i.test(n) ? "DC inverter" : undefined);
      set("Series", first(n, /\b(T3[\w ]*?|Pular(?: Plus)?|Airy Pro|Triple|Super T3 Pro)\b(?: series)?/i));
      break;
    }
    case "kitchen": {
      set("Type", /air fryer microwave/i.test(n) ? "Microwave with air fryer" : /convection/i.test(n) ? "Convection microwave" : /grill/i.test(n) ? "Grill microwave" : /microwave/i.test(n) ? "Solo microwave" : /electric oven/i.test(n) ? "Electric oven" : /water dispenser/i.test(n) ? "Water dispenser" : /twin air fryer|dual.*air fryer/i.test(n) ? "Dual-basket air fryer" : /air fryer/i.test(n) ? "Air fryer" : /pressure cooker/i.test(n) ? "Electric pressure cooker" : undefined);
      set("Capacity", first(n, /\b(\d+(?:\.\d)?)\s?-?\s?(?:l|litres?|liters?|litre)\b/i)?.concat(" litres"));
      set("Power", first(n, /\b(\d{3,4})\s?w\b/i)?.concat("W"));
      if (/water dispenser/i.test(n)) {
        set("Taps", first(n, /\b(\d)\s?taps?\b/i)?.concat(" taps"));
        set("Loading", /bottom load/i.test(n) ? "Bottom load" : undefined);
        set("Door", /glass door/i.test(n) ? "Glass door" : undefined);
        set("Fridge", /with refrigerator/i.test(n) ? "Built-in fridge" : /without refrigerator/i.test(n) ? "No" : undefined);
      }
      break;
    }
    case "televisions": {
      set("Screen", first(n, /\b(\d{2})\s?(?:-?\s?inch(?:es)?|["”″])/i)?.concat(" inch") ?? first(n, /\b(?:tv|led)\s(\d{2})\b|\b(\d{2})\s?(?:led|qled|uhd)\b/i)?.concat(" inch"));
      set("Resolution", /\b(4k|uhd)\b/i.test(n) ? "4K UHD" : /\b(fhd|full hd|2k)\b/i.test(n) ? "Full HD" : /\bhd\b/i.test(n) ? "HD" : undefined);
      set("Panel", /\bqled\b/i.test(n) ? "QLED" : /\boled\b/i.test(n) ? "OLED" : /mini ?led/i.test(n) ? "Mini LED" : "LED");
      set("Smart TV", /google tv/i.test(n) ? "Google TV" : /android/i.test(n) ? "Android TV" : /smart|webos|tizen/i.test(n) ? "Yes" : undefined);
      break;
    }
    case "mobile-phones": {
      const pair = n.match(/\b(\d+)\s?gb\s?[-/+]\s?(\d+)\s?gb\b/i);
      const ram = first(n, /\b(\d+)\s?gb\s?ram\b/i) ?? (pair ? String(Math.min(+pair[1], +pair[2])) : undefined);
      const storage = first(n, /\b(\d+)\s?gb\b(?!\s?ram)/i) ?? (pair ? String(Math.max(+pair[1], +pair[2])) : undefined);
      set("RAM", ram?.concat(" GB"));
      set("Storage", storage && storage !== ram ? `${storage} GB` : pair ? `${Math.max(+pair[1], +pair[2])} GB` : undefined);
      set("Network", /\b5g\b/i.test(n) ? "5G" : undefined);
      break;
    }
    case "refrigerators": {
      set("Capacity", first(n, /\b(\d+(?:\.\d)?)\s?(?:cubic feet|cu\.? ?ft|cft)\b/i)?.concat(" cu ft") ?? first(n, /\b(\d{3})\s?l\b/i)?.concat(" litres"));
      set("Type", /no[- ]frost/i.test(n) ? "No frost" : /freezer/i.test(n) ? "Deep freezer" : /single door|mini|room/i.test(n) ? "Single door" : "Double door");
      set("Inverter", /inverter/i.test(n) ? "Yes" : undefined);
      set("Door", /glass door|\bgd\b/i.test(n) ? "Glass door" : undefined);
      break;
    }
    case "washing-machines": {
      set("Capacity", first(n, /\b(\d+(?:\.\d)?)\s?-?\s?kg\b/i)?.concat(" kg"));
      set("Type", /front load/i.test(n) ? "Front load automatic" : /top load|automatic/i.test(n) ? "Top load automatic" : /twin tub/i.test(n) ? "Twin tub" : /single tub/i.test(n) ? "Single tub" : undefined);
      set("Dryer", /dryer/i.test(n) ? "Built-in dryer" : undefined);
      set("Inverter", /inverter/i.test(n) ? "Yes" : undefined);
      break;
    }
    case "small-appliances": {
      set("Type", /garment steamer/i.test(n) ? "Garment steamer" : /steam iron/i.test(n) ? "Steam iron" : /dry iron|automatic iron/i.test(n) ? "Dry iron" : /air purifier/i.test(n) ? "Air purifier" : /vacuum/i.test(n) ? "Vacuum cleaner" : /geyser|water heater/i.test(n) ? "Water heater" : undefined);
      set("Power", first(n, /\b(\d{3,4})\s?w\b/i)?.concat("W"));
      break;
    }
    case "fans": {
      set("Size", first(n, /\b(\d{2})\s?-?\s?(?:inch|["”])/i)?.concat(" inch"));
      set("Type", /tower/i.test(n) ? "Tower fan" : /pedestal|stand/i.test(n) ? "Pedestal fan" : /ceiling/i.test(n) ? "Ceiling fan" : /velocity|circulator/i.test(n) ? "Floor fan" : /rechargeable|solar|charging/i.test(n) ? "Rechargeable fan" : undefined);
      set("Motor", /inverter|eco|ac-?dc|dc\b/i.test(n) ? "Inverter (energy saving)" : /ceiling/i.test(n) ? "AC copper motor" : undefined);
      break;
    }
    default: {
      set("Capacity", gb);
    }
  }
  return s;
}

// ---------------------------------------------------------------- database rows

const WARRANTY: Record<string, [months: number, details: string]> = {
  processors: [12, "Local warranty 1 year (replacement)"],
  "graphics-cards": [36, "Local warranty 3 years"],
  motherboards: [12, "Local warranty 1 year"],
  memory: [36, "Local warranty 3 years"],
  storage: [36, "Local warranty 3 years"],
  "power-supplies": [36, "Local warranty 3 years"],
  "pc-cases": [0, "Checked on delivery, no warranty on cases"],
  "cpu-coolers": [12, "Local warranty 1 year"],
  monitors: [12, "Local warranty 1 year, dead pixel check on delivery"],
  "keyboards-mice": [6, "Local warranty 6 months"],
  "air-conditioners": [120, "Compressor 10 years, parts 1 year"],
  kitchen: [12, "Brand warranty 1 year"],
  "small-appliances": [12, "Brand warranty 1 year"],
  fans: [24, "Motor 2 years"],
  televisions: [12, "Brand warranty 1 year, panel included"],
  refrigerators: [120, "Compressor 10 years, parts 1 year"],
  "washing-machines": [60, "Motor 5 years, parts 1 year"],
  laptops: [12, "Brand warranty 1 year"],
  audio: [12, "Brand warranty 1 year"],
  "mobile-phones": [12, "Official brand warranty, 1 year"],
  "solar-panels": [144, "Product warranty 12 years, linear power warranty 25-30 years"],
  "solar-inverters": [60, "Brand warranty 5 years"],
  "solar-batteries": [60, "Brand warranty 5 years (or as stated by the brand)"],
};

const BLURB: Record<string, string> = {
  processors: "Desktop processor for gaming and work PCs",
  "graphics-cards": "Graphics card for gaming, streaming and creative work",
  motherboards: "Motherboard for a new PC build or an upgrade",
  memory: "Memory upgrade for faster multitasking",
  storage: "Fast storage for quicker boot and load times",
  "power-supplies": "Reliable power supply for your PC build",
  "pc-cases": "PC case with room for a full gaming build",
  "cpu-coolers": "CPU cooler to keep your processor quiet and cool",
  monitors: "Monitor for gaming, work and study",
  "keyboards-mice": "Gaming and office input device",
};
const PC = new Set(Object.keys(BLURB));
Object.assign(BLURB, {
  "air-conditioners": "Split air conditioner for hot Lahore summers",
  kitchen: "Kitchen appliance for everyday cooking and drinking water",
  "small-appliances": "Home appliance for everyday use",
  fans: "Ceiling fan for quiet, steady airflow",
  televisions: "LED TV for movies, sport and streaming",
  refrigerators: "Refrigerator to keep food fresh for longer",
  "washing-machines": "Washing machine for the family's weekly laundry",
  laptops: "Laptop for study, office work and entertainment",
  audio: "Audio for music, movies and calls",
  "mobile-phones": "Smartphone",
  "solar-panels": "Solar panel for rooftop systems",
  "solar-inverters": "Solar inverter for home systems",
  "solar-batteries": "Battery for solar backup during load shedding",
});

/** Database row for a collected product. Cost is an estimate (85% of the shelf price) until the first purchase. */
export function webProductRow(item: WebItem, categoryId: number) {
  const name = cleanName(item.name);
  const sku = webSku(name);
  const [warrantyMonths, warrantyDetails] = WARRANTY[item.category] ?? [12, "Brand warranty 1 year"];
  const blurb = BLURB[item.category] ?? `${item.brand} product`;
  const pc = PC.has(item.category);
  return {
    sku, slug: webSlug(name, sku), name, brand: item.brand, categoryId,
    costPrice: Math.round(item.price * 0.85), salePrice: Math.round(item.price),
    reorderLevel: item.price > 100000 ? 1 : 2, reorderQty: item.price > 100000 ? 2 : 4,
    warrantyMonths, warrantyDetails,
    installmentEligible: item.price >= 20000,
    image: item.image, specs: deriveSpecs(name, item.category), sourceUrl: item.source,
    description: `${name}. ${blurb}. ${warrantyDetails}. ${pc ? "Tested before delivery, free delivery in Lahore." : "Free delivery and installation in Lahore."}`,
  };
}
