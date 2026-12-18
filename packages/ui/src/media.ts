/**
 * Real product photography for the catalogue, keyed by product SKU.
 *
 * Photos are the manufacturer / retailer product shots for the same (or the closest matching)
 * model, served straight from the source CDN:
 *   images.priceoye.pk (PriceOye), www.lg.com, panasonic.com / panasonic.scene7.com, image.haier.com,
 *   www.sony-asia.com, powerhouseexpress.com.pk (Shopify CDN).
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
};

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
  audio: PRODUCT_MEDIA.P016.images[0],
};

/** Lifestyle photos for banners. */
export const LIFESTYLE = {
  livingRoom: `${SONY}0f40133c27ddc3c551f536e91d5e82b4?fmt=png-alpha&wid=720`,
  kitchen: "https://www.panasonic.com/content/dam/common/Global/get-inspired-section/Kitchen-Appliances/2022/NN-ST34/cooking_2022_GE_NN-ST34NB_KPQ_STK_1.jpg",
  tvFront: `${LG_TV}gallery/10-55-ut80-a/02-gallery/uhd-ut80-65-55-50-a-gallery-03.jpg/jcr:content/renditions/thum-1600x1062.jpeg`,
};

const isUrl = (s?: string | null) => !!s && (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/"));

/** All photos for a product. A URL stored in the product's `image` column comes first. */
export function productImages(p: { sku?: string | null; image?: string | null }): string[] {
  const own = isUrl(p.image) ? [p.image as string] : [];
  const media = p.sku ? PRODUCT_MEDIA[p.sku]?.images ?? [] : [];
  return [...own, ...media];
}

/** The emoji placeholder kept in the database, used only if no photo is available or it fails to load. */
export function productEmoji(image?: string | null) {
  return image && !isUrl(image) ? image : "📦";
}
