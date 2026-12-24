import { describe, it, expect } from "vitest";
import { parseShopify, parseWoo, robotsAllows, shopifyImage } from "../src/web-import-lib";
import { categorize, cleanName, deriveSpecs, detectBrand, isExcluded, webSku } from "../src/web-utils";
import type { WebSource } from "../src/web-sources";
import { allowedUrl } from "../src/media";
import { allStaticMedia, localPhoto, productImages } from "@store/ui/media";

const woo: WebSource = { id: "tm", name: "TM", kind: "woocommerce", base: "https://pc.example", scope: "pc" };
const shop: WebSource = { id: "ph", name: "PH", kind: "shopify", base: "https://home.example", scope: "home" };

const wooProduct = (name: string, price: string, cats: string[], extra: Record<string, unknown> = {}) => ({
  id: 1, name, permalink: `https://pc.example/product/${name.toLowerCase().replace(/\W+/g, "-")}/`,
  prices: { price, currency_code: "PKR", currency_minor_unit: 2 },
  images: [{ src: "https://pc.example/wp-content/uploads/x.webp" }],
  categories: cats.map((c) => ({ name: c, slug: c.toLowerCase() })), is_in_stock: true, is_purchasable: true, ...extra,
});

describe("robots.txt", () => {
  const txt = `User-agent: *\nDisallow: /wp-admin/\nDisallow: /wp-json/wc/store/v1/products/categories\nAllow: /wp-admin/admin-ajax.php\n\nUser-agent: GPTBot\nDisallow: /`;
  it("allows the product feed but not disallowed paths", () => {
    expect(robotsAllows(txt, "/wp-json/wc/store/v1/products?per_page=100")).toBe(true);
    expect(robotsAllows(txt, "/wp-json/wc/store/v1/products/categories?per_page=100")).toBe(false);
    expect(robotsAllows(txt, "/wp-admin/admin-ajax.php")).toBe(true);
  });
  it("follows wildcards, $ anchors and a group for our bot", () => {
    expect(robotsAllows("User-agent: *\nDisallow: /*.json$", "/products.json")).toBe(false);
    expect(robotsAllows("User-agent: *\nDisallow: /*.json$", "/products.json?limit=250")).toBe(true);
    expect(robotsAllows("User-agent: *\nDisallow: /catalog", "/catalog/?ajax=true")).toBe(false);
    expect(robotsAllows("User-agent: *\nAllow: /\nUser-agent: YourStoreCatalogImporter\nDisallow: /", "/products.json")).toBe(false);
    expect(robotsAllows("User-agent: *\nDisallow:", "/anything")).toBe(true);
    expect(robotsAllows("", "/anything")).toBe(true);
  });
});

describe("WooCommerce feed", () => {
  it("turns minor-unit prices into rupees and sorts products into our categories", () => {
    const { items, skipped } = parseWoo([
      wooProduct("AMD Ryzen 5 7500F Processor Tray", "3300000", ["Processors"]),
      wooProduct("MSI GeForce RTX&#8482; 5060 Ti Gaming Trio OC 8GB", "20500000", ["Graphics Card"]),
      wooProduct("Corsair CS750M 750W 80 Plus Gold Power Supply &#8211; Used", "1600000", ["750W Power Supply", "Used Items"]),
      wooProduct("MXG EMA-12 Single Monitor Arm", "750000", ["Gaming Monitors"]),
      wooProduct("Microsoft&#8217;s Windows 11 Pro Key", "300000", []),
      wooProduct("Lian Li Uni Fan SL120 V2", "900000", ["Fans & Kits"]),
      wooProduct("Samsung 990 Pro 1TB NVMe SSD", "7000000", ["Gen 4 NVMe SSD"], { is_in_stock: false }),
      wooProduct("Thermalright Trofeo Vision 360 ARGB AIO Liquid CPU Cooler", "4200000", ["360mm AIO Cooler"], { images: [] }),
    ], woo);
    expect(items.map((i) => [i.category, i.price, i.brand])).toEqual([
      ["processors", 33000, "AMD"],
      ["graphics-cards", 205000, "MSI"],
    ]);
    expect(items[1].name).toBe("MSI GeForce RTX 5060 Ti Gaming Trio OC 8GB");
    expect(skipped).toEqual({ "used or bundle": 2, "not a category we sell": 2, "out of stock": 1, "no photo": 1 });
  });
  it("reads shops that store whole rupees (minor unit 0)", () => {
    const { items } = parseWoo([wooProduct("AMD Ryzen 5 5600 AM4 Processor (TRAY)", "33499", ["Processors"], { prices: { price: "33499", currency_code: "PKR", currency_minor_unit: 0 } })], woo);
    expect(items[0].price).toBe(33499);
  });
});

describe("Shopify feed", () => {
  const p = (title: string, vendor: string, type: string, price: string, available = true, tags: string[] = []) => ({
    title, handle: title.toLowerCase().replace(/\W+/g, "-"), vendor, product_type: type, tags,
    variants: [{ price, available }], images: [{ src: "https://cdn.shopify.com/s/files/1/x.webp?v=1" }],
  });
  it("uses vendor as brand and product type as the shop's category", () => {
    const { items, skipped } = parseShopify({ products: [
      p("Haier HSU-13HFC Triple Series 1.0 Ton Inverter Air Conditioner", "Haier", "Air Conditioner", "112000.00"),
      p("Anex AG-9031 Deluxe Digital Microwave Oven", "Anex", "Microwave Oven", "39850.00"),
      p("Dawlance WD-1060 Water Dispenser", "Dawlance", "Water Dispenser", "39000.00"),
      p("PAK FAN 56-inch Diamond Antique Small Eco Max", "PAK FAN", "Ceiling Fan", "12500.00"),
      p("Stellar White 56 inch Ceiling Fan", "Lahore Fan", "Ceiling Fan", "0.00", false),
      p("ABB MCB Breaker 32A", "ABB", "MCB", "1200.00"),
      p("Stabimatic 12V 7Ah Lead Acid Battery", "Stabimatic", "Battery", "5000.00"),
    ] }, shop);
    expect(items.map((i) => [i.category, i.brand, i.price])).toEqual([
      ["air-conditioners", "Haier", 112000],
      ["kitchen", "Anex", 39850],
      ["kitchen", "Dawlance", 39000],
      ["fans", "Pak Fan", 12500],
    ]);
    expect(items[0].source).toBe("https://home.example/products/haier-hsu-13hfc-triple-series-1-0-ton-inverter-air-conditioner");
    expect(skipped).toEqual({ "out of stock": 1, "not a category we sell": 2 });
  });
  it("sorts a phone shop and an audio brand store", () => {
    const phones = parseShopify({ products: [
      p("Xiaomi Redmi 17 4GB RAM 128GB Storage", "Xiaomi", "Mobile Phones", "62999.00"),
      p("Samsung Galaxy A17 6GB RAM 128GB", "Samsung", "Mobile Phones", "49999.00"),
    ] }, { ...shop, id: "mabdullah" }).items;
    expect(phones.map((i) => [i.category, i.brand])).toEqual([["mobile-phones", "Xiaomi"], ["mobile-phones", "Samsung"]]);
    const audio = parseShopify({ products: [
      p("Trance Infinity Hybrid ANC Headphones", "Audionic Store", "BT HEADPHONE", "7999.00"),
      p("Airbud 550 Slide", "Audionic Store", "TWS", "4999.00"),
      p("Business KLIP-ON 7", "Audionic Store", "Neckband", "2999.00"),
      p("Power Bank 20000mAh", "Audionic Store", "Power Bank", "3999.00"),
    ] }, { ...shop, id: "audionic", brand: "Audionic" }).items;
    expect(audio.map((i) => [i.category, i.brand])).toEqual([["audio", "Audionic"], ["audio", "Audionic"], ["audio", "Audionic"]]);
  });
  it("skips used stock flagged only in tags", () => {
    expect(parseShopify({ products: [p("Gree 1.5 Ton Inverter AC", "Gree", "Air Conditioner", "150000", true, ["Used", "Gree"])] }, shop).items).toHaveLength(0);
  });
});

describe("solar products", () => {
  it("sorts panels, inverters and batteries, and keeps inverter ACs and fridges out", () => {
    const c = (name: string) => categorize({ name, productType: null }, "home");
    expect(c("Longi Hi-MO 7 590W Mono Solar Panel")).toBe("solar-panels");
    expect(c("Jinko Tiger Neo N-Type 585W Bifacial")).toBe("solar-panels");
    expect(c("Inverex Nitrox 6kW Hybrid Solar Inverter")).toBe("solar-inverters");
    expect(c("Solis 10kW On-Grid Inverter")).toBe("solar-inverters");
    expect(c("Pylontech US5000 4.8kWh Lithium Battery")).toBe("solar-batteries");
    expect(c("Haier 1.5 Ton DC Inverter AC")).toBe("air-conditioners");
    expect(c("Dawlance Inverter Refrigerator 9178")).toBe("refrigerators");
    expect(c("Solar Street Light 100W")).toBeNull();
    expect(c("GFC Solar Fan 56 inch AC/DC")).toBe("fans");
  });
});

describe("laptops vs laptop accessories", () => {
  it("keeps laptops whose title lists RAM and SSD, and drops accessories", () => {
    const c = (name: string, scope: "pc" | "home" = "pc", productType: string | null = null) => categorize({ name, productType }, scope);
    expect(c("HP 15-fd0xxx Core i5 13th Gen 8GB RAM 512GB SSD 15.6\" FHD Laptop", "home", "Laptops")).toBe("laptops");
    expect(c("Lenovo IdeaPad Slim 3 Laptop 8GB RAM 256GB SSD", "home")).toBe("laptops");
    expect(c("Dell Inspiron 15 3520 Laptop 8GB RAM 512GB SSD")).toBe("laptops");
    expect(c("ASUS TUF Gaming F15 Laptop (Backlit Keyboard) 16GB RAM")).toBe("laptops");
    expect(c("Samsung 990 EVO 1TB NVMe SSD for Laptop and Desktop")).toBe("storage");
    for (const accessory of ["Kingston 8GB DDR4 3200 SODIMM Laptop RAM", "Havit F2056 Laptop Cooling Pad", "Universal Laptop Charger 65W", "Laptop Stand Aluminium Adjustable", "Cooler Master Notebook Cooler U2 Plus"])
      expect(c(accessory), accessory).not.toBe("laptops");
  });
});

describe("names, brands, categories and specs", () => {
  it("cleans retailer titles and gives the same product the same SKU", () => {
    expect(cleanName("Intel Core i5-14400F Processor &#8211; Tray Price in Pakistan")).toBe("Intel Core i5-14400F Processor - Tray");
    expect(webSku("AMD Ryzen 5 7600 Gaming Processor - TRAY")).toBe(webSku("AMD Ryzen 5 7600 Processor (Tray)"));
    expect(webSku("AMD Ryzen 5 7600 Processor (Tray)")).not.toBe(webSku("AMD Ryzen 5 7600X Processor (Tray)"));
  });
  it("detects brands from the name", () => {
    expect(detectBrand("Super Flower Leadex III 850W")).toBe("Super Flower");
    expect(detectBrand("WD Blue SN5000 1TB")).toBe("Western Digital");
    expect(detectBrand("Attack Shark X6 Mouse")).toBe("Attack Shark");
    expect(detectBrand("Anything", "UGREEN")).toBe("Ugreen");
  });
  it("keeps accessories out of the main categories", () => {
    expect(categorize({ name: "ASUS ROG Strix XG27 Monitor Stand" }, "pc")).toBeNull();
    expect(categorize({ name: "Logitech G Pro Mouse Pad XL" }, "pc")).toBeNull();
    expect(categorize({ name: "Kingston Fury Beast 16GB DDR5 5600MHz" }, "pc")).toBe("memory");
    expect(categorize({ name: "Gigabyte B650M Gaming WiFi DDR5", shopCategories: ["B650 Motherboard"] }, "pc")).toBe("motherboards");
    expect(categorize({ name: "Royal Ceiling Fan 56 inch", productType: "Ceiling Fan" }, "home")).toBe("fans");
    expect(categorize({ name: "Cooler Master Case Fan 120mm" }, "home")).toBeNull();
    expect(isExcluded("Ryzen 5 5600 + RTX 4060 Gaming PC Build")).toBe(true);
  });
  it("reads compare-table specs from names", () => {
    expect(deriveSpecs("MSI B850 Gaming Plus WiFi Motherboard", "motherboards")).toEqual({ Chipset: "B850", Socket: "AM5", "Wi-Fi": "Built-in" });
    expect(deriveSpecs("Super Flower Leadex III 850W 80 Plus Gold Power Supply", "power-supplies")).toEqual({ Wattage: "850W", Efficiency: "80 Plus Gold" });
    expect(deriveSpecs("Intel Core i5-14400F Processor (Tray)", "processors")).toMatchObject({ Socket: "LGA1700", Graphics: "Needs a graphics card" });
    expect(deriveSpecs("Gree GS-24AITH24S 2.0 Ton Inverter Split AC", "air-conditioners")).toMatchObject({ Capacity: "2.0 ton", Type: "DC inverter" });
  });
});

describe("appliance shops from the December 2026 list", () => {
  const surmawala: WebSource = { id: "sw", name: "Surmawala", kind: "shopify", base: "https://www.surmawala.pk", scope: "home", brandFromName: true, useTags: true };
  const item = (title: string, tags: string[], price = "50000.00") => ({
    title, handle: "x", vendor: "Surmawala", product_type: "-", tags,
    variants: [{ price, available: true }], images: [{ src: "https://cdn.shopify.com/s/files/1/0829/6490/6267/files/a.png?v=1" }],
  });
  it("reads the brand from the title when the vendor is the shop itself, and categories from tags", () => {
    const { items } = parseShopify({ products: [
      item("Candy - The Italian Style by Haier 32 - C32H5X - Google TV - Bazel Less", ["LED TV"], "41499.00"),
      item("Infinix Note 60 Pro (8GB-256GB)", ["Android Phones"], "136999.00"),
      item("HAIER TWO DOOR INVERTER REFRIGERATOR Model HRF-246 IPPA", ["Refrigerators"], "72999.00"),
      item("Kenwood 8kg Single Tub Washing Machine KWM-899W", ["Washing Machines"], "21999.00"),
      item("E-Lite ETF-002 – TOWER FAN – 38″INCH – BLACK", ["Fans"], "25499.00"),
      item("Westpoint Professional Handy Garment Steamer WF-1353", ["Iron & Garment Care"], "8562.00"),
      item("Home Essentials Trio: Premium Sandwich Maker + Premium Electric Kettle + Imported Deluxe Automatic Iron", ["Iron"], "6999.00"),
      item("Dell Chromebook 3180 (Refurbished With Original Charger Included _ Without Box)", ["Laptops & Accessories"], "14999.00"),
    ] }, surmawala);
    expect(items.map((i) => [i.category, i.brand])).toEqual([
      ["televisions", "Candy"], ["mobile-phones", "Infinix"], ["refrigerators", "Haier"],
      ["washing-machines", "Kenwood"], ["fans", "E-Lite"], ["small-appliances", "Westpoint"],
    ]);
    expect(items[0].image).toBe("https://cdn.shopify.com/s/files/1/0829/6490/6267/files/a.png?v=1&width=800");
  });
  it("asks Shopify for a smaller photo only on its own image server", () => {
    expect(shopifyImage("//cdn.shopify.com/s/files/1/x.webp")).toBe("https://cdn.shopify.com/s/files/1/x.webp?width=800");
    expect(shopifyImage("https://example.com/x.webp")).toBe("https://example.com/x.webp");
  });
  it("reads TV, phone, fridge and washer specs from names", () => {
    expect(deriveSpecs("Dawlance 55inch PrisMAX QLED Google TV", "televisions")).toMatchObject({ Screen: "55 inch", Panel: "QLED", "Smart TV": "Google TV" });
    expect(deriveSpecs("Infinix Note 60 Pro (8GB-256GB)", "mobile-phones")).toEqual({ RAM: "8 GB", Storage: "256 GB" });
    expect(deriveSpecs("Tecno Spark 50 - 128GB - 6GB RAM", "mobile-phones")).toEqual({ RAM: "6 GB", Storage: "128 GB" });
    expect(deriveSpecs("Dawlance 91999 Acce Pro Inverter Refrigerator | 20 Cu Ft | Direct Cool | Double Door", "refrigerators")).toMatchObject({ Capacity: "20 cu ft", Type: "Double door", Inverter: "Yes" });
    expect(deriveSpecs("LG F2Y1VYP6J 9 kg Front Load Washing Machine (Inverter DD, Steam)", "washing-machines")).toEqual({ Capacity: "9 kg", Type: "Front load automatic", Inverter: "Yes" });
  });
});

describe("photos saved in the store", () => {
  it("only downloads from public web addresses", () => {
    expect(allowedUrl("https://techmatched.pk/wp-content/uploads/2024/01/Ryzen-5-7500F.png")).toBe(true);
    for (const bad of ["http://localhost:3000/x.png", "http://127.0.0.1/x", "http://192.168.1.5/x", "http://10.0.0.2/x", "http://db:5432/", "file:///etc/passwd", "ftp://x.com/a", "not a url"]) {
      expect(allowedUrl(bad), bad).toBe(false);
    }
  });
  it("sends photos from other websites through the store's /img route", () => {
    expect(localPhoto("https://cdn.shopify.com/a.png?v=1")).toBe("/img?u=https%3A%2F%2Fcdn.shopify.com%2Fa.png%3Fv%3D1");
    expect(localPhoto("/icon.svg")).toBe("/icon.svg");
    expect(productImages({ sku: "W-1x9k2p0", image: "https://x.pk/a.png" })[0]).toMatch(/^\/img\?sku=W-1x9k2p0&v=/);
    expect(productImages({ sku: "W-1x9k2p0", image: "https://x.pk/a.png" })[0]).not.toBe(productImages({ sku: "W-1x9k2p0", image: "https://x.pk/b.png" })[0]);
    expect(productImages({ sku: "P001", image: "📺" }).length).toBeGreaterThan(0);
    expect(allStaticMedia().size).toBeGreaterThan(50);
  });
});
