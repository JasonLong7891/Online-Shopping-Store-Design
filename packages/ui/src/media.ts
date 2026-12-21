/**
 * Real product photography for the catalogue, keyed by product SKU.
 *
 * Photos are the manufacturer / retailer product shots for the same (or the closest matching)
 * model, served straight from the source CDN:
 *   images.priceoye.pk (PriceOye), www.lg.com, panasonic.com / panasonic.scene7.com, image.haier.com,
 *   www.sony-asia.com, powerhouseexpress.com.pk (Shopify CDN).
 * P017 and P018 are bigger/smaller sizes of P001 and P002 (same series and design), so they share those photos.
 * Products collected from retailers (SKUs starting "W-") keep their photo URL in the product's `image` column.
 *
 * Swap any entry for your own photos at any time: put files in apps/shop/public/products/ and use
 * "/products/<file>.jpg", or store a full image URL in the product's `image` column, which always wins.
 * Before going live, check you have the right to use each photo (most brands allow authorised
 * resellers to use their press images; your own shots are the safest choice).
 */

export interface ProductMedia {
  /** Gallery, first image is the main one. */
  images: string[];
  /** Model shown in the photos, for alt text. */
  model: string;
  /** Page the photos were taken from. */
  source: string;
}

const PO = "https://images.priceoye.pk/";
const PH = "https://powerhouseexpress.com.pk/cdn/shop/files/";
const LG_TV = "https://www.lg.com/content/dam/channel/wcms/sg/products/tvs/4k-uhd/ut80/";
const LG_VC = "https://www.lg.com/content/dam/channel/wcms/eg_en/images/vacuum-cleaners/vc5320nntr_aprqeec_efeg_eg_en_c/";
const SONY = "https://www.sony-asia.com/image/";
const S7 = "https://panasonic.scene7.com/is/image/Panasonic/";
const TM = "https://techmatched.pk/wp-content/uploads/";
const LG_SB = "https://www.lg.com/content/dam/channel/wcms/au/images/sound-bars/s40t_dausllk_ehap_au_c/gallery/";

export const PRODUCT_MEDIA: Record<string, ProductMedia> = {
  // Samsung 43" Crystal UHD 4K Smart LED TV
  P001: {
    model: "Samsung 43\" Crystal UHD DU7000",
    source: "https://priceoye.pk/led-tv/samsung/samsung-43-inch-4k-uhd-smart-crystal-uhd-tv-du7000",
    images: [
      `${PO}samsung-43-inch-4k-uhd-smart-crystal-uhd-tv-du7000-pakistan-priceoye-scohr-500x500.webp`,
      `${PO}samsung-43-inch-4k-uhd-smart-crystal-uhd-tv-du7000-pakistan-priceoye-nmlrf-500x500.webp`,
      `${PO}samsung-43-inch-4k-uhd-smart-crystal-uhd-tv-du7000-pakistan-priceoye-scohr.png`,
    ],
  },
  // LG 55" 4K UHD Smart TV
  P002: {
    model: "LG 55\" UHD UT80 (55UT8050PSB)",
    source: "https://www.lg.com/sg/tvs-soundbars/4k-uhd-tvs/55ut8050psb/",
    images: [
      `${LG_TV}nea/55ut8050psb/55ut80-2010x1334.jpg/jcr:content/renditions/thum-1600x1062.jpeg`,
      `${LG_TV}gallery/10-55-ut80-a/02-gallery/uhd-ut80-65-55-50-a-gallery-03.jpg/jcr:content/renditions/thum-1600x1062.jpeg`,
      `${LG_TV}gallery/10-55-ut80-a/02-gallery/uhd-ut80-65-55-50-a-gallery-04.jpg/jcr:content/renditions/thum-1600x1062.jpeg`,
      `${LG_TV}gallery/10-55-ut80-a/02-gallery/uhd-ut80-65-55-50-a-gallery-05.jpg/jcr:content/renditions/thum-1600x1062.jpeg`,
    ],
  },
  // Haier 14 cu ft Inverter Refrigerator
  P003: {
    model: "Haier 14 cu ft Digital Inverter (HRF-398IDB-RT)",
    source: "https://priceoye.pk/refrigerators/haier/haier-13-cu-ft-digital-inverter-series-hrf398idb-rt",
    images: [
      `${PO}haier-13-cu-ft-digital-inverter-series-hrf398idb-rt-pakistan-priceoye-pdn6d-500x500.webp`,
      `${PO}haier-13-cu-ft-digital-inverter-series-hrf398idb-rt-pakistan-priceoye-yg1nh-500x500.webp`,
      `${PO}haier-13-cu-ft-digital-inverter-series-hrf398idb-rt-pakistan-priceoye-xvyj9-500x500.webp`,
      `${PO}haier-13-cu-ft-digital-inverter-series-hrf398idb-rt-pakistan-priceoye-1pag8-500x500.webp`,
    ],
  },
  // Gree 1.5 Ton Inverter AC
  P004: {
    model: "Gree 1.5 Ton Pular (GS-18PITH11W)",
    source: "https://priceoye.pk/ac/gree/gree-1-5-ton-pular-series-inverter-split-ac-gs-18pith11w",
    images: [
      `${PO}gree-1-5-ton-pular-series-inverter-split-ac-gs-18pith11w-pakistan-priceoye-7cyzr-500x500.webp`,
      `${PO}gree-1-5-ton-pular-series-inverter-split-ac-gs-18pith11w-pakistan-priceoye-7cyzr.png`,
    ],
  },
  // Haier Automatic Washing Machine 8kg
  P005: {
    model: "Haier top-load automatic (HWM 85-1708)",
    source: "https://www.haier.com/pk/washing-machines/hwm85-1708.shtml",
    images: ["https://image.haier.com/pk/washing-machines/W020191010577165114652_480.png"],
  },
  // Panasonic Microwave Oven 25L
  P006: {
    model: "Panasonic 25L Solo Microwave (NN-ST34NB)",
    source: "https://www.panasonic.com/ae/consumer/cooking/microwave-ovens/nn-st34nb.html",
    images: [
      `${S7}ast-1755961-3?fmt=png-alpha&wid=644&hei=644`,
      "https://www.panasonic.com/content/dam/panasonic/ae/en/pim/dam/NN/NN-ST3/NN-ST34NB/ast-1755964.jpg",
      "https://www.panasonic.com/content/dam/common/Global/get-inspired-section/Kitchen-Appliances/2022/NN-ST34/cooking_2022_GE_NN-ST34NB_KPQ_STK_1.jpg",
    ],
  },
  // Samsung Galaxy A-Series (8/256GB)
  P007: {
    model: "Samsung Galaxy A56 5G",
    source: "https://priceoye.pk/mobiles/samsung/samsung-galaxy-a56-5g",
    images: [
      `${PO}samsung-galaxy-a56-pakistan-priceoye-35bpw-500x500.webp`,
      `${PO}samsung-galaxy-a56-pakistan-priceoye-64cvl-500x500.webp`,
      `${PO}samsung-galaxy-a56-pakistan-priceoye-xdz17-500x500.webp`,
    ],
  },
  // Redmi Note 14 (8/256GB)
  P008: {
    model: "Xiaomi Redmi Note 14",
    source: "https://priceoye.pk/mobiles/xiaomi/xiaomi-redmi-note-14",
    images: [
      `${PO}xiaomi-redmi-note-14-pakistan-priceoye-zper5-500x500.webp`,
      `${PO}xiaomi-redmi-note-14-pakistan-priceoye-gpjw9-500x500.webp`,
      `${PO}xiaomi-redmi-note-14-pakistan-priceoye-ynqdm-500x500.webp`,
    ],
  },
  // Dell Inspiron 15 Core i5 Laptop
  P009: {
    model: "Dell Inspiron 15 3530 (Core i5-1334U)",
    source: "https://priceoye.pk/laptops/dell/dell-inspiron-15-3530-13th-gen-core-i5-1334u",
    images: [
      `${PO}dell-inspiron-15-3530-13th-gen-core-i5-1334u-pakistan-priceoye-0n15v-500x500.webp`,
      `${PO}dell-inspiron-15-3530-13th-gen-core-i5-1334u-pakistan-priceoye-i20z2-500x500.webp`,
      `${PO}dell-inspiron-15-3530-13th-gen-core-i5-1334u-pakistan-priceoye-mog6u-500x500.webp`,
      `${PO}dell-inspiron-15-3530-13th-gen-core-i5-1334u-pakistan-priceoye-6ntao-500x500.webp`,
    ],
  },
  // Philips Air Fryer
  P010: {
    model: "Philips 3000 Series Airfryer (HD9200/90)",
    source: "https://powerhouseexpress.com.pk/products/philips-hd9200-90-3000-series-air-fryer",
    images: [`${PH}philips-hd9200-90-3000-series-air-fryer.webp?v=1747317055&width=1000`],
  },
  // Pak Fan Ceiling Fan 56"
  P011: {
    model: "Pak Fan 56\" Deluxe Eco Max",
    source: "https://powerhouseexpress.com.pk/products/pak-fan-56-inch-deluxe-eco-max",
    images: [
      `${PH}pak-fan-56-inch-deluxe-eco-max.webp?v=1772639823&width=1000`,
      `${PH}pak-fan-56-inch-deluxe-eco-max_74a402ee-78f2-45b9-9640-2e3a5cd2a7fd.webp?v=1772639823&width=1000`,
      `${PH}pak-fan-56-inch-deluxe-eco-max_9a80a09b-9c3a-48c1-9151-49917dfcad0c.webp?v=1772639823&width=1000`,
    ],
  },
  // Midea Water Dispenser
  P012: {
    model: "Midea YL-2037S water dispenser",
    source: "https://powerhouseexpress.com.pk/products/midea-yl-2037s-b-top-load-water-dispenser",
    images: [
      `${PH}midea-yl-2037s-b-top-load-water-dispenser_6c8f39cb-207f-4c97-aabe-473f2a288c9e.webp?v=1782348063&width=1000`,
      `${PH}midea-yl-2037s-b-top-load-water-dispenser-black_1933a70c-670f-4ae4-92f0-abc890e0db31.webp?v=1782348039&width=1000`,
    ],
  },
  // Philips Steam Iron
  P013: {
    model: "Philips EasySpeed steam iron (GC1742/46)",
    source: "https://powerhouseexpress.com.pk/products/philips-gc1742-46-steam-iron",
    images: [
      `${PH}philips-gc1742-46-steam-iron.webp?v=1747318512&width=1000`,
      `${PH}philips-gc1742-46-steam-iron_f30d778b-c664-4350-bb26-e1910d10fffb.webp?v=1747318517&width=1000`,
    ],
  },
  // Panasonic Blender 1.5L
  P014: {
    model: "Panasonic 1.5L Blender (MX-EX1511)",
    source: "https://www.panasonic.com/sg/consumer/kitchen-appliance/food-preparation/blender/mx-ex1511wsp.html",
    images: [
      `${S7}ast-3778565?fmt=png-alpha&wid=644&hei=644`,
      "https://www.panasonic.com/content/dam/panasonic/sg/en/pim/dam/MX/MX-EX1/MX-EX1511WSP/ast-1567921.jpg",
    ],
  },
  // LG Vacuum Cleaner
  P015: {
    model: "LG bagless 2000W (VC5320NNTR)",
    source: "https://www.lg.com/eg_en/vacuum-cleaners/vc5320nntr/",
    images: [`${LG_VC}Z-01.jpg?w=800`, `${LG_VC}Z-02.jpg?w=800`, `${LG_VC}Z-03.jpg?w=800`],
  },
  // Sony Soundbar 2.1
  P016: {
    model: "Sony HT-S400 2.1ch soundbar",
    source: "https://www.sony-asia.com/electronics/sound-bars/ht-s400",
    images: [
      `${SONY}7fc14e756300807519fde2f4c9996b9f?fmt=pjpeg&bgcolor=FFFFFF&bgc=FFFFFF&wid=1200&hei=630`,
      `${SONY}024af3dc9f8b573c9becc433678fd1ec?fmt=png-alpha&wid=720`,
      `${SONY}08013cd80a90ad7c71d63547e92a4e60?fmt=png-alpha&wid=720`,
      `${SONY}0f40133c27ddc3c551f536e91d5e82b4?fmt=png-alpha&wid=720`,
    ],
  },

  // ---- Added products
  // Samsung 55" DU7000: same series and design as P001
  P017: {
    model: "Samsung Crystal UHD DU7000 series",
    source: "https://priceoye.pk/led-tv/samsung/samsung-43-inch-4k-uhd-smart-crystal-uhd-tv-du7000",
    images: [] as string[],
  },
  // LG 43" UT80: same series and design as P002
  P018: {
    model: "LG UHD UT80 series",
    source: "https://www.lg.com/sg/tvs-soundbars/4k-uhd-tvs/55ut8050psb/",
    images: [] as string[],
  },
  P019: {
    model: "Infinix Hot 50",
    source: "https://priceoye.pk/mobiles/infinix/infinix-hot-50",
    images: [
      `${PO}infinix-hot-50-pakistan-priceoye-rfh2y-500x500.webp`,
      `${PO}infinix-hot-50-pakistan-priceoye-tovrs-500x500.webp`,
      `${PO}infinix-hot-50-pakistan-priceoye-s152u-500x500.webp`,
    ],
  },
  P020: {
    model: "Tecno Spark 30 Pro",
    source: "https://priceoye.pk/mobiles/tecno/tecno-spark-30-pro",
    images: [
      `${PO}tecno-spark-30-pro-pakistan-priceoye-ulqot-500x500.webp`,
      `${PO}tecno-spark-30-pro-pakistan-priceoye-pm7ty-500x500.webp`,
      `${PO}tecno-spark-30-pro-pakistan-priceoye-mkh87-500x500.webp`,
    ],
  },
  P021: {
    model: "Vivo Y29",
    source: "https://priceoye.pk/mobiles/vivo/vivo-y29",
    images: [
      `${PO}vivo-y29-pakistan-priceoye-2233y-500x500.webp`,
      `${PO}vivo-y29-pakistan-priceoye-atc7c-500x500.webp`,
    ],
  },
  P022: {
    model: "Haier 1.5 Ton Triple Inverter (HSU-18HFCF)",
    source: "https://priceoye.pk/ac/haier/haier-1-5-ton-triple-inverter-series-ac-hsu-18hfcf-013usdc-w",
    images: [
      `${PO}haier-1-5-ton-triple-inverter-series-ac-hsu-18hfcf-013usdc-w-pakistan-priceoye-nfv5v-500x500.webp`,
      `${PO}haier-1-5-ton-triple-inverter-series-ac-hsu-18hfcf-013usdc-w-pakistan-priceoye-8nnsa-500x500.webp`,
    ],
  },
  P023: {
    model: "Orient 1.5 Ton Supreme DC Inverter",
    source: "https://priceoye.pk/ac/orient/orient-1-5-ton-supreme-series-dc-inverter",
    images: [`${PO}orient-1-5-ton-supreme-series-dc-inverter-pakistan-priceoye-eoxdr-500x500.webp`],
  },
  P024: {
    model: "Dawlance 14 cu ft (9188)",
    source: "https://priceoye.pk/refrigerators/compare/dawlance-14-cu-ft-mds-9188-vs-haier-17-cu-ft-double-door-hrf618s",
    images: [`${PO}dawlance-14-cu-ft-mds-9188-pakistan-priceoye-aedj8-500x500.webp`],
  },
  P025: {
    model: "Orient 14 cu ft refrigerator",
    source: "https://priceoye.pk/refrigerators/compare/haier-14-cu-ft-inverter-series-hrf438id-vs-orient-14-cu-ft",
    images: [`${PO}orient-14-cu-ft-pakistan-priceoye-g0nxz-500x500.webp`],
  },
  P026: {
    model: "Gree 14 cu ft (GR340VHCI)",
    source: "https://priceoye.pk/refrigerators/compare/dawlance-12-cu-ft-lvs-plus-series-9175-vs-gree-14-cu-ft-gr340vhci",
    images: [`${PO}gree-14-cu-ft-gr340v-hci-pakistan-priceoye-idfwo-500x500.webp`],
  },
  P027: {
    model: "Haier HWM 120-826",
    source: "https://www.haier.com/pk/washing-machines/hwm120-826.shtml",
    images: ["https://image.haier.com/pk/washing-machines/W020190929395161692113_480.png"],
  },
  P028: {
    model: "Haier HWM120-35FF",
    source: "https://www.haier.com/pk/washing-machines/hwm120-35ff.shtml",
    images: ["https://image.haier.com/pk/washing-machines/W020190903605572250787_1200.png"],
  },
  P029: {
    model: "HP 250 G10 (Core i5-1334U)",
    source: "https://priceoye.pk/laptops/hp/hp-250-g10-raptor-lake-13th-gen-core-i5-8gb-512gb-ssd",
    images: [
      `${PO}hp-250-g10-raptor-lake-13th-gen-core-i5-8gb-512gb-ssd-pakistan-priceoye-5nymh-500x500.webp`,
      `${PO}hp-250-g10-raptor-lake-13th-gen-core-i5-8gb-512gb-ssd-pakistan-priceoye-ix3pa-500x500.webp`,
      `${PO}hp-250-g10-raptor-lake-13th-gen-core-i5-8gb-512gb-ssd-pakistan-priceoye-9t0wq-500x500.webp`,
      `${PO}hp-250-g10-raptor-lake-13th-gen-core-i5-8gb-512gb-ssd-pakistan-priceoye-qvo93-500x500.webp`,
    ],
  },
  P030: {
    model: "Lenovo IdeaPad Slim 3 (Core i5 13th gen)",
    source: "https://priceoye.pk/laptops/lenovo/lenovo-ideapad-slim-3-core-i5-13th-gen-8gb-512gb",
    images: [
      `${PO}lenovo-ideapad-slim-3-core-i5-13th-gen-8gb-512gb-pakistan-priceoye-3c3vy-500x500.webp`,
      `${PO}lenovo-ideapad-slim-3-core-i5-13th-gen-8gb-512gb-pakistan-priceoye-2rb34-500x500.webp`,
      `${PO}lenovo-ideapad-slim-3-core-i5-13th-gen-8gb-512gb-pakistan-priceoye-n9vzu-500x500.webp`,
      `${PO}lenovo-ideapad-slim-3-core-i5-13th-gen-8gb-512gb-pakistan-priceoye-i0erf-500x500.webp`,
    ],
  },
  P031: {
    model: "Pak Fan 56\" Crystal Eco Max",
    source: "https://powerhouseexpress.com.pk/products/pak-fan-56-inch-crystal-eco-max",
    images: [
      `${PH}pak-fan-56-inch-crystal-eco-max.webp?v=1772639799&width=1000`,
      `${PH}pak-fan-56-inch-crystal-eco-max_945bc41a-778d-4e29-9692-794d3d9e8e7f.webp?v=1772639799&width=1000`,
      `${PH}pak-fan-56-inch-crystal-eco-max_2d8b1717-37a8-425a-93a0-88a2f3fa0940.webp?v=1772639799&width=1000`,
    ],
  },
  P032: {
    model: "GFC Fanoos 56\" inverter",
    source: "https://powerhouseexpress.com.pk/products/gfc-fanoos-ceiling-inverter-fan",
    images: [`${PH}gfc-56-inch-fanoos-ceiling-inverter-fan_87573076-4ec0-41ac-91dc-54f97e8aa32f.webp?v=1746231516&width=1000`],
  },
  P033: {
    model: "GFC Proud AC-DC 56\"",
    source: "https://powerhouseexpress.com.pk/products/gfc-proud-ac-dc-ceiling-fan",
    images: [
      `${PH}gfc-proud-ac-dc-ceiling-fan_9ead7791-7a36-4761-bb97-cabd481f6086.webp?v=1772612887&width=1000`,
      `${PH}gfc-proud-ac-dc-ceiling-fan-golden_13471493-4ec4-4a07-9385-55b8e408cd1c.webp?v=1772612887&width=1000`,
      `${PH}gfc-proud-ac-dc-ceiling-fan-lw_1325d00a-7d9f-460c-8f1e-eb840bd4bfee.webp?v=1772612887&width=1000`,
      `${PH}gfc-proud-ac-dc-ceiling-fan-dw_79819e71-8ad0-4aaa-9f6c-e24a6f1052a3.webp?v=1772612887&width=1000`,
    ],
  },
  P034: {
    model: "LG S40T soundbar",
    source: "https://www.lg.com/au/speakers/soundbars/s40t/",
    images: [
      `${LG_SB}DZ-01.jpg?w=800`,
      `${LG_SB}DZ-02.jpg?w=800`,
      `${LG_SB}DZ-03.jpg?w=800`,
      `${LG_SB}DZ-04.jpg?w=800`,
    ],
  },
  P035: {
    model: "Faster XB6000 soundbar",
    source: "https://powerhouseexpress.com.pk/products/faster-xb6000-sound-bar",
    images: [
      `${PH}faster-xb6000-sound-bar_2.webp?v=1744589471&width=1000`,
      `${PH}faster-xb6000-sound-bar_3.webp?v=1744589477&width=1000`,
      `${PH}faster-xb6000-sound-bar_4.webp?v=1744589484&width=1000`,
    ],
  },
};
// Same series, same design: reuse the sister model's photos
PRODUCT_MEDIA.P017.images = PRODUCT_MEDIA.P001.images;
PRODUCT_MEDIA.P018.images = PRODUCT_MEDIA.P002.images;

/** Category tiles: a representative product photo per category slug. */
export const CATEGORY_MEDIA: Record<string, string> = {
  televisions: PRODUCT_MEDIA.P002.images[0],
  "mobile-phones": PRODUCT_MEDIA.P008.images[0],
  "air-conditioners": PRODUCT_MEDIA.P004.images[0],
  refrigerators: PRODUCT_MEDIA.P003.images[0],
  "washing-machines": PRODUCT_MEDIA.P005.images[0],
  laptops: PRODUCT_MEDIA.P009.images[0],
  kitchen: PRODUCT_MEDIA.P010.images[0],
  "small-appliances": PRODUCT_MEDIA.P013.images[0],
  fans: PRODUCT_MEDIA.P031.images[0],
  audio: PRODUCT_MEDIA.P016.images[0],
  // Computer parts (retailer photos, see packages/db/src/catalog-web.ts)
  "computer-parts": `${TM}2025/07/334.png`,
  processors: `${TM}2026/07/AMD-Ryzen-7-7800X3D_converted.webp`,
  "graphics-cards": `${TM}2025/07/334.png`,
  motherboards: `${TM}2025/09/ASRock-B550M-Pro-SE-Motherboard_converted.webp`,
  memory: `${TM}2024/03/XPG-Spectrix-D35G-RGB-16GB-2x8GB-3200MHz-C16-DDR4-DRAM-Desktop-Memory_converted.webp`,
  storage: `${TM}2024/08/Samsung-990-PRO_converted.webp`,
  "power-supplies": `${TM}2024/09/Pic-1-5.png`,
  "pc-cases": `${TM}2026/07/Asus-Rog-Strix-Helios-II_converted.webp`,
  "cpu-coolers": `${TM}2026/07/ThermalRight-Trofeo-Vision-360mm-ARGB-Liquid-Cpu-Cooler_converted.webp`,
  monitors: `${TM}2025/10/3.png`,
  "keyboards-mice": `${TM}2026/12/AULA-F87-PRO-TKL_converted.webp`,
};

/** Lifestyle photos for banners. */
export const LIFESTYLE = {
  livingRoom: `${SONY}0f40133c27ddc3c551f536e91d5e82b4?fmt=png-alpha&wid=720`,
  kitchen: "https://www.panasonic.com/content/dam/common/Global/get-inspired-section/Kitchen-Appliances/2022/NN-ST34/cooking_2022_GE_NN-ST34NB_KPQ_STK_1.jpg",
  tvFront: `${LG_TV}gallery/10-55-ut80-a/02-gallery/uhd-ut80-65-55-50-a-gallery-03.jpg/jcr:content/renditions/thum-1600x1062.jpeg`,
};

const isUrl = (s?: string | null) => !!s && (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/"));

/** Short stable hash, so a product's photo address changes when its photo URL changes (fresh browser cache). */
function tag(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/**
 * Address the browser should load a photo from: photos from other websites go through the store's own
 * /img route, which keeps a copy in the database (works even when the original site blocks hotlinking).
 */
export function localPhoto(src: string): string;
export function localPhoto(src?: string | null): string | null | undefined;
export function localPhoto(src?: string | null) {
  return src && /^https?:\/\//i.test(src) ? `/img?u=${encodeURIComponent(src)}` : src;
}

/** Every photo URL built into the catalogue (product galleries, category tiles, banners). */
export function allStaticMedia(): Set<string> {
  return new Set([
    ...Object.values(PRODUCT_MEDIA).flatMap((m) => m.images),
    ...Object.values(CATEGORY_MEDIA),
    ...Object.values(LIFESTYLE),
  ]);
}

/**
 * All photos for a product. Products collected from other shops (SKU "W-...") ask the store for their photo
 * by SKU: it serves the saved copy, and finds one on the product's shop page if the product has none.
 * Otherwise a URL stored in the product's `image` column comes first.
 */
export function productImages(p: { sku?: string | null; image?: string | null }): string[] {
  if (p.sku?.startsWith("W-")) return [`/img?sku=${encodeURIComponent(p.sku)}&v=${tag(p.image ?? "")}`];
  const own = isUrl(p.image) ? [p.image as string] : [];
  const media = p.sku ? PRODUCT_MEDIA[p.sku]?.images ?? [] : [];
  return [...own, ...media];
}

/** The emoji placeholder kept in the database, used only if no photo is available or it fails to load. */
export function productEmoji(image?: string | null) {
  return image && !isUrl(image) ? image : "📦";
}
