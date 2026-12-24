/**
 * The product catalogue used by the sample data (seed.ts) and by add-products.ts, which adds any
 * missing products to an existing database without touching sales, customers or stock history.
 * Photos for each SKU live in packages/ui/src/media.ts. More products collected from Pakistani
 * retailers (with their photo URLs) live in catalog-web.ts.
 */

export interface CatalogCategory { name: string; slug: string; icon: string; sort: number; parent?: string }

/** Top-level categories (shown in the header) and the Computer parts subcategories. */
export const CATEGORIES: CatalogCategory[] = [
  { name: "Televisions", slug: "televisions", icon: "📺", sort: 1 },
  { name: "Mobile phones", slug: "mobile-phones", icon: "📱", sort: 2 },
  { name: "Laptops", slug: "laptops", icon: "💻", sort: 3 },
  { name: "Computer parts", slug: "computer-parts", icon: "🧰", sort: 4 },
  { name: "Air conditioners", slug: "air-conditioners", icon: "🌀", sort: 5 },
  { name: "Refrigerators", slug: "refrigerators", icon: "❄️", sort: 6 },
  { name: "Washing machines", slug: "washing-machines", icon: "🧺", sort: 7 },
  { name: "Kitchen", slug: "kitchen", icon: "🍳", sort: 8 },
  { name: "Small appliances", slug: "small-appliances", icon: "🔌", sort: 9 },
  { name: "Audio", slug: "audio", icon: "🔊", sort: 10 },
  { name: "Fans", slug: "fans", icon: "💨", sort: 11 },
  { name: "Solar", slug: "solar", icon: "☀️", sort: 12 },
  // ---- Computer parts
  { name: "Processors", slug: "processors", icon: "🧠", sort: 1, parent: "computer-parts" },
  { name: "Graphics cards", slug: "graphics-cards", icon: "🎮", sort: 2, parent: "computer-parts" },
  { name: "Motherboards", slug: "motherboards", icon: "🧩", sort: 3, parent: "computer-parts" },
  { name: "RAM", slug: "memory", icon: "💾", sort: 4, parent: "computer-parts" },
  { name: "SSD and storage", slug: "storage", icon: "💽", sort: 5, parent: "computer-parts" },
  { name: "Power supplies", slug: "power-supplies", icon: "⚡", sort: 6, parent: "computer-parts" },
  { name: "PC cases", slug: "pc-cases", icon: "🗄️", sort: 7, parent: "computer-parts" },
  { name: "CPU coolers", slug: "cpu-coolers", icon: "🧊", sort: 8, parent: "computer-parts" },
  { name: "Monitors", slug: "monitors", icon: "🖥️", sort: 9, parent: "computer-parts" },
  { name: "Keyboards and mice", slug: "keyboards-mice", icon: "⌨️", sort: 10, parent: "computer-parts" },
  // ---- Solar (the solar design site prices its quotes from these)
  { name: "Solar panels", slug: "solar-panels", icon: "☀️", sort: 1, parent: "solar" },
  { name: "Solar inverters", slug: "solar-inverters", icon: "⚡", sort: 2, parent: "solar" },
  { name: "Solar batteries", slug: "solar-batteries", icon: "🔋", sort: 3, parent: "solar" },
];

export type CatalogProduct = [
  sku: string, name: string, brand: string, category: string, cost: number, price: number, reorderLevel: number, reorderQty: number,
  warrantyMonths: number, warrantyDetails: string, emoji: string, installments: boolean, popularity: number, specs: Record<string, string>,
];

export const PRODUCTS: CatalogProduct[] = [
  // ---- Original 16
  ["P001", "Samsung 43\" Crystal UHD 4K Smart LED TV", "Samsung", "televisions", 42000, 54900, 4, 10, 24, "Panel 2 years, parts and labour 1 year", "📺", true, 1.6, { Screen: "43 inch, 4K UHD, HDR10+", "Smart TV": "Tizen, YouTube, Netflix", Ports: "3 HDMI, 2 USB" }],
  ["P002", "LG 55\" 4K UHD Smart TV", "LG", "televisions", 78000, 99500, 3, 6, 24, "Panel 2 years, parts 1 year", "📺", true, 0.8, { Screen: "55 inch, 4K UHD", "Smart TV": "webOS", Sound: "20W" }],
  ["P003", "Haier 14 cu ft Inverter Refrigerator", "Haier", "refrigerators", 61000, 77900, 3, 6, 120, "Compressor 10 years, parts 1 year", "❄️", true, 1.0, { Capacity: "14 cu ft", Type: "Inverter, frost free", Energy: "A+" }],
  ["P004", "Gree 1.5 Ton Inverter AC", "Gree", "air-conditioners", 88000, 112000, 3, 6, 120, "Compressor 10 years, PCB 3 years", "🌀", true, 0.9, { Capacity: "1.5 ton", Type: "DC inverter, heat and cool", Saving: "Up to 60%" }],
  ["P005", "Haier Automatic Washing Machine 8kg", "Haier", "washing-machines", 55000, 69900, 3, 5, 60, "Motor 5 years, parts 1 year", "🧺", true, 0.7, { Capacity: "8 kg", Type: "Fully automatic, top load" }],
  ["P006", "Panasonic Microwave Oven 25L", "Panasonic", "kitchen", 17500, 23900, 5, 10, 12, "Brand service centre, 1 year parts", "🔥", false, 0.9, { Capacity: "25 litres", Power: "900W" }],
  ["P007", "Samsung Galaxy A-Series (8/256GB)", "Samsung", "mobile-phones", 48000, 57900, 6, 15, 12, "Official brand warranty, 1 year", "📱", true, 2.4, { Memory: "8GB RAM, 256GB", Camera: "50MP", Battery: "5000 mAh" }],
  ["P008", "Redmi Note 14 (8/256GB)", "Xiaomi", "mobile-phones", 31000, 38500, 8, 20, 12, "Official brand warranty, 1 year", "📱", true, 2.8, { Memory: "8GB RAM, 256GB", Camera: "108MP", Battery: "5500 mAh" }],
  ["P009", "Dell Inspiron 15 Core i5 Laptop", "Dell", "laptops", 118000, 142000, 2, 4, 12, "On-site 1 year, battery 6 months", "💻", true, 0.5, { CPU: "Intel Core i5, 13th gen", RAM: "16GB", Storage: "512GB SSD" }],
  ["P010", "Philips Air Fryer 5L", "Philips", "kitchen", 14500, 19900, 5, 12, 24, "Replacement within 2 years", "🍟", false, 1.5, { Capacity: "5 litres", Power: "1700W" }],
  ["P011", "Pak Fan Ceiling Fan 56\"", "Pak Fan", "fans", 7200, 9800, 10, 30, 24, "Motor 2 years", "💨", false, 2.2, { Size: "56 inch", Motor: "Copper winding" }],
  ["P012", "Midea Water Dispenser", "Midea", "kitchen", 21000, 27500, 3, 6, 12, "Compressor 1 year", "🚰", false, 0.4, { Type: "Hot and cold, 3 taps" }],
  ["P013", "Philips Steam Iron", "Philips", "small-appliances", 4200, 5900, 8, 20, 24, "Replacement within 2 years", "👕", false, 1.1, { Power: "2200W" }],
  ["P014", "Panasonic Blender 1.5L", "Panasonic", "small-appliances", 6800, 8900, 6, 12, 24, "Motor 2 years", "🥤", false, 0.6, { Capacity: "1.5 litres" }],
  ["P015", "LG Vacuum Cleaner", "LG", "small-appliances", 16500, 21900, 3, 5, 24, "Motor 2 years", "🧹", false, 0.25, { Power: "2000W", Type: "Bagless" }],
  ["P016", "Sony Soundbar 2.1", "Sony", "audio", 26000, 33900, 3, 5, 12, "Brand warranty, 1 year", "🔊", false, 0.15, { Output: "320W", Channels: "2.1", Connectivity: "Bluetooth, HDMI ARC" }],

  // ---- Added: more choice in every category
  // Televisions
  ["P017", "Samsung 55\" Crystal UHD 4K Smart TV (DU7000)", "Samsung", "televisions", 128000, 159900, 2, 4, 24, "Panel 2 years, parts and labour 1 year", "📺", true, 0.5, { Screen: "55 inch, 4K UHD, HDR10+", "Smart TV": "Tizen, YouTube, Netflix", Ports: "3 HDMI, 2 USB" }],
  ["P018", "LG 43\" UHD AI 4K Smart TV (UT80)", "LG", "televisions", 62000, 79900, 3, 5, 24, "Panel 2 years, parts 1 year", "📺", true, 0.7, { Screen: "43 inch, 4K UHD", "Smart TV": "webOS 24, Magic Remote", Processor: "α5 AI Processor 4K Gen7" }],
  // Mobile phones
  ["P019", "Infinix Hot 50 (8/256GB)", "Infinix", "mobile-phones", 35500, 41999, 6, 15, 12, "Official brand warranty, 1 year", "📱", true, 2.0, { Memory: "8GB RAM, 256GB", Processor: "MediaTek Helio G100", "SIM": "Dual SIM" }],
  ["P020", "Tecno Spark 30 Pro (8/256GB)", "Tecno", "mobile-phones", 37500, 44999, 6, 15, 12, "Official brand warranty, 1 year", "📱", true, 1.6, { Memory: "8GB RAM, 256GB", OS: "Android 14, HiOS 14", "SIM": "Dual SIM" }],
  ["P021", "Vivo Y29 (8/256GB)", "Vivo", "mobile-phones", 42000, 49999, 5, 12, 12, "Official brand warranty, 1 year", "📱", true, 1.4, { Memory: "8GB RAM, 256GB", Camera: "50MP + 2MP", Screen: "6.68 inch", OS: "Android 15" }],
  // Air conditioners
  ["P022", "Haier 1.5 Ton Triple Inverter AC (HSU-18HFCF)", "Haier", "air-conditioners", 104000, 129900, 2, 4, 60, "Compressor 5 years, parts 1 year", "🌀", true, 0.7, { Capacity: "1.5 ton", Type: "Triple inverter", Saving: "High efficiency" }],
  ["P023", "Orient 1.5 Ton Supreme DC Inverter AC", "Orient", "air-conditioners", 118000, 146000, 2, 4, 120, "Compressor 10 years, parts 1 year", "🌀", true, 0.5, { Capacity: "1.5 ton", Type: "DC inverter, wall mounted" }],
  // Refrigerators
  ["P024", "Dawlance 14 cu ft Refrigerator (9188)", "Dawlance", "refrigerators", 68000, 84900, 3, 5, 144, "Compressor 12 years", "❄️", true, 0.9, { Capacity: "14 cu ft, 400 litres", Type: "Top freezer, double door", Size: "603 x 1650 x 595 mm" }],
  ["P025", "Orient 14 cu ft Refrigerator", "Orient", "refrigerators", 63000, 79900, 3, 5, 120, "Compressor 10 years, parts 1 year", "❄️", true, 0.6, { Capacity: "14 cu ft, 380 litres", Type: "Top freezer, double door" }],
  ["P026", "Gree 14 cu ft Refrigerator (GR340VHCI)", "Gree", "refrigerators", 66000, 82500, 3, 5, 120, "Compressor 10 years, parts 1 year", "❄️", true, 0.4, { Capacity: "14 cu ft", Type: "Top freezer, double door" }],
  // Washing machines
  ["P027", "Haier Automatic Washing Machine 12kg (HWM 120-826)", "Haier", "washing-machines", 76000, 94900, 2, 4, 60, "Motor 5 years, parts 1 year", "🧺", true, 0.4, { Capacity: "12 kg", Type: "Fully automatic, top load", Spin: "1300 RPM", Lid: "Tempered glass, soft closing" }],
  ["P028", "Haier Single Tub Washer 12kg (HWM120-35FF)", "Haier", "washing-machines", 21000, 26900, 4, 8, 24, "Motor 2 years", "🧺", true, 0.9, { Capacity: "12 kg", Type: "Semi automatic, single tub", Lid: "Transparent top cover" }],
  // Laptops
  ["P029", "HP 250 G10 Core i5 13th Gen (8GB/512GB)", "HP", "laptops", 160000, 189999, 2, 3, 12, "Brand warranty, 1 year", "💻", true, 0.4, { CPU: "Intel Core i5-1334U, 13th gen", RAM: "8GB", Storage: "512GB SSD", Screen: "15.6 inch" }],
  ["P030", "Lenovo IdeaPad Slim 3 Core i5 13th Gen", "Lenovo", "laptops", 155000, 184999, 2, 3, 12, "Brand warranty, 1 year", "💻", true, 0.45, { CPU: "Intel Core i5-13420H, 13th gen", RAM: "8GB DDR4", Storage: "512GB SSD" }],
  // Fans
  ["P031", "Pak Fan Crystal Eco Max 56\" Inverter Fan", "Pak Fan", "fans", 9800, 12900, 6, 15, 60, "PCB 5 years, motor 5 years", "💨", false, 1.4, { Size: "56 inch", Motor: "BLDC inverter, 30W max", Blades: "3", Remote: "Included" }],
  ["P032", "GFC Fanoos 56\" Inverter Ceiling Fan", "GFC", "fans", 19500, 24500, 4, 8, 36, "Company warranty 3 years", "💨", false, 0.6, { Size: "56 inch", Motor: "Inverter", Blades: "5", Sweep: "1400 mm" }],
  ["P033", "GFC Proud AC-DC Ceiling Fan 56\"", "GFC", "fans", 11500, 14900, 6, 12, 36, "Company warranty 3 years", "💨", false, 1.0, { Size: "56 inch", Motor: "AC-DC, 30W / 45W", Blades: "3", Sweep: "1400 mm" }],
  // Audio
  ["P034", "LG S40T 2.1ch Soundbar 300W", "LG", "audio", 31000, 39900, 3, 5, 12, "Brand warranty, 1 year", "🔊", false, 0.3, { Output: "300W", Channels: "2.1", Connectivity: "Bluetooth, USB, Optical, HDMI ARC" }],
  ["P035", "Faster XB6000 2.1ch Soundbar 60W", "Faster", "audio", 20500, 26500, 3, 6, 12, "Brand warranty, 1 year", "🔊", false, 0.35, { Output: "60W RMS", Channels: "2.1", Connectivity: "Bluetooth 5.0, AUX, USB" }],
];

export const slugify = (s: string) => s.toLowerCase().replace(/["'.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Database row for a catalogue product (categoryId resolved by the caller). */
export function productRow(p: CatalogProduct, categoryId: number) {
  return {
    sku: p[0], name: p[1], slug: slugify(p[1]), brand: p[2], categoryId, costPrice: p[4], salePrice: p[5], reorderLevel: p[6], reorderQty: p[7],
    warrantyMonths: p[8], warrantyDetails: p[9], image: p[10], installmentEligible: p[11], specs: p[13],
    description: `${p[1]} with official ${p[2]} warranty. ${p[9]}. Free delivery and installation in Lahore.`,
  };
}
