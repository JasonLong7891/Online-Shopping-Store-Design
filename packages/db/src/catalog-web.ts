/**
 * Real products collected from Pakistani retailers' public product feeds (December 2026), with their
 * shelf prices and the retailers' own product photos:
 *   TechMatched (techmatched.pk) and RB Tech N Games (rbtechngames.com), two of the PC shops Dhoondlai
 *   compares; Powerhouse Express (powerhouseexpress.com.pk) and Surmawala (surmawala.pk) for TVs, phones
 *   and appliances.
 * Loaded by the sample data (seed.ts) and by add-products.ts. To pull every product those shops list,
 * run the web importer (import-web.ts, `pnpm db:import-web`).
 *
 * Prices are the retailers' prices on the day they were collected; set your own in the admin.
 * Photos are hotlinked from the retailers. Before going live, use your own photos or check you may use these.
 */
import type { WebItem } from "./web-utils";

const TM = "https://techmatched.pk/wp-content/uploads/";
const TMP = "https://techmatched.pk/product/";
const RB = "https://rbtechngames.com/wp-content/uploads/";
const RBP = "https://rbtechngames.com/shop-2/computers/";
const PH = "https://cdn.shopify.com/s/files/1/0726/3541/6891/files/";
const PHP = "https://powerhouseexpress.com.pk/products/";
// Surmawala's originals are up to 1200px; Shopify's image server sends an 800px copy.
const SW = (path: string) => `https://cdn.shopify.com/s/files/1/0829/6490/6267/${path}&width=800`;
const SWP = "https://www.surmawala.pk/products/";

type Row = [name: string, brand: string, price: number, image: string, source: string];
const group = (category: string, rows: Row[]): WebItem[] => rows.map(([name, brand, price, image, source]) => ({ name, brand, category, price, image, source }));

export const WEB_PRODUCTS: WebItem[] = [
  ...group("processors", [
    ["AMD Ryzen 5 3600 Processor (Tray)", "AMD", 23000, TM + "2021/05/AMD-Ryzen-5-3600-Tray-Processor.png", TMP + "amd-ryzen-5-3600-processor-tray-pakistan/"],
    ["AMD Ryzen 5 5600 Processor (Tray)", "AMD", 33499, RB + "2023/02/amd_ryzen5_5600.jpg", RBP + "processors/amd-ryzen-5-5600-am4-processor-tray/"],
    ["AMD Ryzen 5 5600X Processor (Tray)", "AMD", 34500, TM + "2023/06/AMD-Ryzen-5-5600X-Tray-Processor.png", TMP + "ryzen-5-5600x-desktop-processor-tray/"],
    ["AMD Ryzen 7 5700X Processor (Tray)", "AMD", 44500, TM + "2025/03/Untitled-design-20_converted-5.webp", TMP + "amd-ryzen-7-5700x-desktop-processor-tray/"],
    ["AMD Ryzen 7 5800X Processor", "AMD", 52000, TM + "2024/05/1-10.png", TMP + "amd-ryzen-7-5800x-desktop-processor-tray/"],
    ["AMD Ryzen 5 7500F Processor (Tray)", "AMD", 33000, TM + "2024/01/Ryzen-5-7500F.png", TMP + "amd-ryzen-5-7500f-processor-tray-pakistan/"],
    ["AMD Ryzen 5 7600 Processor (Tray)", "AMD", 36499, RB + "2023/08/rbtech_ryzen_7600.jpeg", RBP + "processors/amd-ryzen-5-7600-gaming-processor-tray/"],
    ["AMD Ryzen 5 7600X Processor (Tray)", "AMD", 45000, TM + "2023/07/Ryzen-5-7600X-Tray-Processor-.png", TMP + "amd-ryzen-5-7600x-desktop-processor-tray/"],
    ["AMD Ryzen 5 8400F Processor (Tray)", "AMD", 28000, TM + "2024/11/Untitled-design-77.png", TMP + "amd-ryzen-5-8400f-tray-processor-pakistan/"],
    ["AMD Ryzen 7 7700 Processor (Tray)", "AMD", 49999, RB + "2024/07/rbtech_amd_ryzen_7_7700_tray.jpg", RBP + "processors/amd-ryzen-7-7700-gaming-processor-tray/"],
    ["AMD Ryzen 7 7800X3D Processor (Box)", "AMD", 99000, TM + "2026/07/AMD-Ryzen-7-7800X3D_converted.webp", TMP + "amd-ryzen-7-7800x3d-box-processor-pakistan/"],
    ["AMD Ryzen 5 9600X Processor (Tray)", "AMD", 48499, RB + "2025/03/rbtech_amd_ryzen_5_9600x.avif", RBP + "processors/amd-ryzen-5-9600x-desktop-processor-tray/"],
    ["AMD Ryzen 7 9700X Processor", "AMD", 79999, RB + "2024/11/rbtech_amd_ryzen_7_9700x.avif", RBP + "processors/amd-ryzen-7-9700x-desktop-processor/"],
    ["Intel Core i3-12100 Processor (Tray)", "Intel", 25000, TM + "2023/07/1-1.png", TMP + "buy-intel-i3-12100-processor-pakistan-tm/"],
    ["Intel Core i5-13400F Processor (Tray)", "Intel", 39000, TM + "2023/02/Pic-1.png", TMP + "intel-core-i5-13400f-processor-tray/"],
    ["Intel Core i5-14400F Processor (Tray)", "Intel", 42000, TM + "2024/05/Pic-3.png", TMP + "intel-core-i5-14400f-processor-tray-pakista/"],
  ]),
  ...group("graphics-cards", [
    ["Asus Dual GeForce RTX 3050 6GB OC Graphics Card", "ASUS", 69999, RB + "2024/11/rbtech_asus_dual_rtx_3050_oc_3.webp", RBP + "graphics-card/asus-dual-geforce-rtx-3050-6gb-oc-graphics-card-new-without-box/"],
    ["Zotac Gaming GeForce RTX 5050 Twin Edge 8GB Graphics Card", "Zotac", 124999, RB + "2026/05/rbtech_zotac_rtx_5050_twin_edge.jpg", RBP + "graphics-card/zotac-gaming-geforce-rtx-5050-twin-edge-8gb-graphics-card/"],
    ["PNY GeForce RTX 5060 8GB Dual Fan Graphics Card", "PNY", 164000, TM + "2025/07/Untitled-design-10_converted.webp", TMP + "pny-nvidia-geforce-rtx-5060-8gb-dual-fan/"],
    ["Gigabyte GeForce RTX 5060 Windforce OC 8GB Graphics Card", "Gigabyte", 165000, TM + "2025/06/GIGABYTE-GeForce-RTX-5060-WINDFORCE-OC-8G-GPU-in-Pakistan-TechMatched-1_converted.webp", TMP + "gigabyte-geforce-rtx-5060-winddforce-oc-8gb/"],
    ["Zotac Gaming GeForce RTX 5060 Twin Edge OC 8GB Graphics Card", "Zotac", 172000, TM + "2025/07/gpu_converted-3.webp", TMP + "zotac-gaming-rtx-5060-twin-edge-oc-8gb-gpu/"],
    ["Zotac Gaming GeForce RTX 5060 Ti 8GB Twin Edge Graphics Card", "Zotac", 179999, RB + "2026/07/rbtech_zotac_rtx_5060_ti_8gb.jpg", RBP + "graphics-card/zotac-gaming-geforce-rtx-5060-ti-8gb-twin-edge-graphics-card/"],
    ["MSI GeForce RTX 5060 Ti Gaming Trio OC 8GB Graphics Card", "MSI", 205000, TM + "2026/07/MSI-GeForce-RTX™-5060-Ti-8G-GAMING-TRIO-OC_converted.webp", TMP + "msi-rtx-5060-ti-gaming-trio-oc-8gb-gddr7/"],
    ["Sapphire Pulse Radeon RX 9060 XT OC 16GB Graphics Card", "Sapphire", 204999, RB + "2025/11/rbtech_sapphire_pulse__rx_9060_xt_oc_16gb.webp", RBP + "graphics-card/sapphire-pulse-amd-radeon-rx-9060-xt-oc-16gb-graphics-card/"],
    ["PNY GeForce RTX 5060 Ti 16GB Dual Fan OC Graphics Card", "PNY", 258000, TM + "2025/07/334.png", TMP + "pny-rtx-5060-ti-16gb-dual-fan-oc-gpu/"],
    ["Gigabyte GeForce RTX 5070 Windforce OC SFF 12GB GDDR7 Graphics Card", "Gigabyte", 305000, TM + "2026/01/455.png", TMP + "gigabyte-rtx-5070-windforce-oc-sff-12gb-gpu/"],
    ["PNY GeForce RTX 5070 12GB ARGB OC Triple Fan Graphics Card", "PNY", 305000, TM + "2026/12/pny-geforce-rtx-5070-12gb-argb-oc-triple-fan-graphics-card.webp", TMP + "pny-geforce-rtx-5070-12gb-argb-oc-triple-fan-graphics-card/"],
    ["Gigabyte GeForce RTX 5070 Ti Gaming OC 16GB Graphics Card", "Gigabyte", 450000, TM + "2025/01/Buy-Gigabyte-GeForce-RTX-5070-Ti-GAMING-OC-16GB-Graphics-Card-in-Pakistan-TechMatched_converted.webp", TMP + "gigabyte-rtx-5070-ti-gaming-oc-16gb-gddr7/"],
    ["Asus ROG Astral GeForce RTX 5080 16GB White OC Edition Graphics Card", "ASUS", 749999, RB + "2025/12/rbtech_asus_rog_astral_rtx_5080_16gb_oc_white.png", RBP + "graphics-card/asus-rog-astral-geforce-rtx-5080-16gb-white-oc-edition-graphics-card/"],
  ]),
  ...group("motherboards", [
    ["MSI B450M-A Pro Max II Motherboard", "MSI", 22500, TM + "2024/08/MSI-B450M-A-Pro-Max-II_converted.webp", TMP + "msi-b450m-a-pro-max-ii-motherboard-pakistan/"],
    ["MSI Pro B550M-B DDR4 Motherboard", "MSI", 28500, TM + "2026/06/MSI-B550m-B-DDR4.png", TMP + "msi-pro-b550m-b-ddr4-motherboard/"],
    ["Gigabyte B550M Aorus Elite Motherboard", "Gigabyte", 33500, TM + "2021/01/339.png", TMP + "gigabyte-b550m-aorus-elite-motherboard/"],
    ["ASRock B550M Pro SE Motherboard", "ASRock", 37000, TM + "2025/09/ASRock-B550M-Pro-SE-Motherboard_converted.webp", TMP + "asrock-b550m-pro-se-motherboard/"],
    ["MSI Pro A620M-B Motherboard", "MSI", 28900, TM + "2025/07/MOTHERBOARD_converted.webp", TMP + "msi-pro-a620m-b-am5-micro-atx-motherboard/"],
    ["MSI Pro B760M-P DDR5 Motherboard", "MSI", 36000, TM + "2024/08/MSI-PRO-B760M-P-D5-Motherboard_converted.webp", TMP + "msi-pro-b760m-p-micro-atx-motherboard/"],
    ["MSI B850 Gaming Plus WiFi Motherboard", "MSI", 70000, TM + "2025/05/Untitled-design-33_converted-5.webp", TMP + "msi-b850-gaming-plus-wifi-motherboard/"],
    ["Asus ProArt Z890-Creator WiFi Motherboard", "ASUS", 181500, TM + "2025/07/PRO-ART-2_converted.webp", TMP + "asus-proart-z890-creator-wifi-motherboard/"],
  ]),
  ...group("memory", [
    ["HIKSEMI Hiker 3200MHz DDR4 Desktop Memory", "Hiksemi", 15000, TM + "2025/12/282.png", TMP + "hiksemi-hiker-3200mhz-ddr4-desktop-memory/"],
    ["Apacer 3200MHz DDR4 Desktop Memory", "Apacer", 17000, TM + "2025/05/Untitled-design-2025-05-30T121747.088.png", TMP + "apacer-ddr4-3200mhz-desktop-memory-ram/"],
    ["Lexar 3200MHz DDR4 UDIMM Desktop Memory", "Lexar", 18500, TM + "2023/06/ddr4udimm_slider_8GB_1.png", TMP + "lexar-3200mhz-ddr4-udimm-desktop-memory/"],
    ["Adata 5600MHz DDR5 SO-DIMM Laptop Memory", "ADATA", 38500, TM + "2026/03/Adata-5600MHz-C46-DDR5-SO-DIMM-Laptop-Memory_converted.webp", TMP + "adata-5600mhz-c46-ddr5-so-dimm/"],
    ["XPG Spectrix D35G RGB 16GB (2x8GB) 3200MHz DDR4 Desktop Memory", "XPG", 44000, TM + "2024/03/XPG-Spectrix-D35G-RGB-16GB-2x8GB-3200MHz-C16-DDR4-DRAM-Desktop-Memory_converted.webp", TMP + "xpg-spectrix-d35g-rgb-16gb-2x8gb-3200mhz/"],
    ["XPG Spectrix D35G RGB 32GB (2x16GB) 3200MHz DDR4 Desktop Memory", "XPG", 68500, TM + "2024/08/Pic-2-16.png", TMP + "xpg-spectrix-d35g-rgb-32gb-2-16gb-3200mhz/"],
    ["Apacer Panther 32GB 6000MHz DDR5 CL38 Desktop Memory", "Apacer", 160000, TM + "2026/06/Apacer-PANTHER-32GB-6000MHz-DDR5-CL38.png", TMP + "apacer-panther-32gb-6000mhz-ddr5-ram/"],
    ["XPG Lancer Blade RGB 32GB (2x16GB) 6000MHz DDR5 Desktop Memory", "XPG", 170500, TM + "2024/08/XPG-Lancer-Blade-RGB-32GB-2x16GB-6000MHz-C36-DRAM-Memory_converted.webp", TMP + "xpg-lancer-blade-rgb-32gb-2-16gb-6000mhz/"],
  ]),
  ...group("storage", [
    ["Lexar NM610 Pro M.2 2280 PCIe Gen3 NVMe SSD", "Lexar", 23000, TM + "2025/10/1444444.png", TMP + "lexar-nm610-pro-m-2-2280-pcle-gen3-4-nvme/"],
    ["Lexar NM620 512GB M.2 2280 NVMe SSD", "Lexar", 25500, TM + "2023/06/111-2.png", TMP + "lexar-nm620-m-2-2280-pcle-nvme-ssd/"],
    ["Lexar NQ780 M.2 2280 PCIe Gen4 NVMe SSD", "Lexar", 26500, TM + "2025/09/81.png", TMP + "lexar-nq780-m-2-2280-pcle-gen-4-4-nvme-ssd/"],
    ["WD Blue SN5000 1TB NVMe SSD", "Western Digital", 42000, TM + "2025/03/Untitled-design-3_converted-30.webp", TMP + "western-digital-wd-blue-sn5000-1tb-nvme-ssd/"],
    ["Kingston NV3 PCIe 4.0 NVMe M.2 SSD", "Kingston", 42000, TM + "2025/01/Kingston-NV3-1_converted.webp", TMP + "kingston-nv3-pcle-4-0-nvme-ssd-pakistan/"],
    ["XPG Gammix S70 Blade 1TB PCIe Gen4 M.2 2280 NVMe SSD", "XPG", 51500, TM + "2023/06/1000-4.png", TMP + "xpg-gammix-s70-blade-1tb-pcle-gen4-nvme-ssd/"],
    ["Samsung 990 Pro PCIe 4.0 NVMe M.2 SSD", "Samsung", 70000, TM + "2024/08/Samsung-990-PRO_converted.webp", TMP + "samsung-990-pro-pcle-4-0-nvme-m-2-ssd/"],
  ]),
  ...group("power-supplies", [
    ["Super Flower Zillion 650W 80 Plus Bronze Power Supply", "Super Flower", 15500, TM + "2024/09/Pic-1-3.png", TMP + "super-flower-zillion-650w-bronze-psu/"],
    ["Super Flower Zillion DB 750W 80 Plus Bronze Power Supply", "Super Flower", 16500, TM + "2024/09/Pic-1-4.png", TMP + "super-flower-zillion-db-750w-80-bronze-psu/"],
    ["Thermalright SP-850 850W 80 Plus Platinum Fully Modular Power Supply", "Thermalright", 28000, TM + "2025/12/254.png", TMP + "thermalright-sp-850-850w-80-platinum-psu/"],
    ["XPG Core Reactor II 850W 80 Plus Gold Power Supply (White)", "XPG", 32000, TM + "2025/06/Untitled-design-2025-06-21T210147.781_converted.webp", TMP + "xpg-core-reactor-ii-850w-80-plus-gold-white/"],
    ["Super Flower Leadex III 850W 80 Plus Gold Power Supply", "Super Flower", 32000, TM + "2024/09/Pic-1-5.png", TMP + "super-flower-leadex-iii-gold-850w-gold-psu/"],
    ["Asus TUF Gaming 850W 80 Plus Gold Power Supply", "ASUS", 35000, TM + "2025/06/Asus-Tuf-Gaming-1000W-Gold-Fully-Modular-Power-Supply-in-Pakistan-TechMatched-3_converted.webp", TMP + "asus-tuf-gaming-8500w-gold-power-supply/"],
  ]),
  ...group("pc-cases", [
    ["Thunder Triumph ATX Gaming Case (Black)", "Thunder", 9500, TM + "2023/11/1-50.png", TMP + "thunder-triumph-atx-gaming-case-black/"],
    ["Boost Enclosure Pro Series P100 Gaming Case", "Boost", 10500, TM + "2025/08/1_5ea091bf-3099-4c1e-8003-f04be0.png", TMP + "boost-enclosure-pro-series-p100-gaming-case/"],
    ["Boost Enclosure Pro Series P300 ATX Gaming Case", "Boost", 12500, TM + "2025/08/Boost-Enclosure-Pro-Series-P300_converted.webp", TMP + "boost-enclosure-pro-series-p300-gaming-case/"],
    ["XPG Valor Air Mid-Tower ATX Gaming Case (Black)", "XPG", 12800, TM + "2023/11/2-4.png", TMP + "xpg-valor-air-atx-black-gaming-case/"],
    ["Sonic K10 ATX ARGB Gaming PC Case", "Sonic", 13500, TM + "2025/09/111-1.png", TMP + "sonic-k10-atx-gaming-pc-case-3x-argb-fans/"],
    ["AMS Forest ATX PC Case", "AMS", 15000, TM + "2026/06/8.avif", TMP + "ams-forest-atx-pc-case-price-in-pakistan/"],
    ["Ease EC124B Pro ARGB Gaming Case", "Ease", 20000, TM + "2024/07/63-8.png", TMP + "ease-ec124b-pro-argb-gaming-case/"],
    ["Asus ROG Strix Helios II EATX Gaming PC Case (White)", "ASUS", 90000, TM + "2026/07/Asus-Rog-Strix-Helios-II_converted.webp", TMP + "asus-rog-strix-helios-ii-eatx-case-white/"],
  ]),
  ...group("cpu-coolers", [
    ["ID-Cooling SE-802-SD V3 CPU Air Cooler", "ID-Cooling", 3000, TM + "2026/01/ID-Cooling-SE-802-SD-V3-Air-Cooler_converted-1.webp", TMP + "id-cooling-se-802-sd-v3-cpu-air-cooler/"],
    ["ID-Cooling SE-214-XT ARGB CPU Air Cooler", "ID-Cooling", 5500, TM + "2023/07/1-35.png", TMP + "id-cooling-se-214-xt-argb-cpu-air-cooler/"],
    ["ID-Cooling SE-214-XT V2 ARGB CPU Air Cooler", "ID-Cooling", 5500, TM + "2026/01/ID-Cooling-SE-214-XT-V2-ARGB-Air-Cooler_converted.webp", TMP + "id-cooling-se-214-xt-v2-argb-cpu-air-cooler/"],
    ["ID-Cooling Frozn A620 Pro SE ARGB CPU Air Cooler", "ID-Cooling", 10000, TM + "2026/01/ID-Cooling-Frozn-A620-Pro-SE-ARGB-1.png", TMP + "id-cooling-frozn-a620-pro-se-argb/"],
    ["ID-Cooling Frozn A410 DW Dual Fan CPU Air Cooler (White)", "ID-Cooling", 10000, TM + "2024/09/Untitled-design-2025-05-17T222446.051_converted.webp", TMP + "id-cooling-frozn-a410-dw-dual-fan-cooler/"],
    ["Thermalright Trofeo Vision 360 ARGB AIO Liquid CPU Cooler 360mm", "Thermalright", 42000, TM + "2026/07/ThermalRight-Trofeo-Vision-360mm-ARGB-Liquid-Cpu-Cooler_converted.webp", TMP + "thermalright-trofeo-vision-360-argb-cooler/"],
  ]),
  ...group("monitors", [
    ["MSI MAG 255F E20 25-inch FHD Gaming Monitor", "MSI", 36000, TM + "2025/07/monitor.png", TMP + "msi-mag-255f-e20-25-inch-fhd-gaming-monitor/"],
    ["MSI MAG 274QF X24 27-inch QHD 165Hz Gaming Monitor", "MSI", 64000, TM + "2025/10/3.png", TMP + "msi-mag-274qf-x24-gaming-monitor-27-inch/"],
    ["KTC M27T6 27-inch Mini LED QHD 180Hz IPS Gaming Monitor", "KTC", 78000, TM + "2026/10/KTC-M27T6-27-Inch-Mini-LED-Gaming-Monitor-–-180Hz-QHD-Fast-IPS-Display_converted.webp", TMP + "ktc-m27t6-27-inch-mini-led-gaming-monitor/"],
    ["Asus TUF VG27WQ 27-inch WQHD 165Hz Curved Gaming Monitor", "ASUS", 94500, TM + "2026/11/ASUS-TUF-VG27WQ-27-Inch-165Hz-WQHD-Curved-Gaming-Monitor_converted.webp", TMP + "asus-tuf-vg27wq-27-curved-gaming-monitor/"],
    ["Asus TUF Gaming VG27AQML1A 27-inch 1440p 260Hz IPS Gaming Monitor", "ASUS", 115000, TM + "2026/11/ASUS-TUF-Gaming-VG27AQML1A-27-Inch-1440p-260Hz-IPS-Gaming-Monitor_converted.webp", TMP + "asus-tuf-gaming-vg27aqml1a-gaming-monitor/"],
    ["Asus ROG Swift OLED PG27UCDM 27-inch 4K Gaming Monitor", "ASUS", 390000, TM + "2026/09/Asus-Rog-Swift-OLED-PG27UCDM_converted.webp", TMP + "asus-rog-swift-oled-pg27ucdm-gaming-monitor/"],
  ]),
  ...group("keyboards-mice", [
    ["Attack Shark X11 Wireless Gaming Mouse with RGB Charging Dock (Black)", "Attack Shark", 6800, TM + "2024/11/Untitled-design-13_converted-1.webp", TMP + "attack-shark-x11-black-gaming-mouse/"],
    ["HyperX Pulsefire Haste 2 Wired Gaming Mouse", "HyperX", 9500, TM + "2025/07/HyperX-Pulsefire-Haste-2-Wired_converted.webp", TMP + "buy-hyperx-pulsefire-haste-2-wired-gaming-m/"],
    ["Attack Shark X6 Wireless Gaming Mouse", "Attack Shark", 10500, TM + "2025/02/Untitled-design-4_converted-2.webp", TMP + "attack-shark-x6-gaming-mouse/"],
    ["Attack Shark X3 Max Wireless Gaming Mouse", "Attack Shark", 11000, TM + "2025/05/Untitled-design-2025-05-17T125841.240_converted.webp", TMP + "attack-shark-x3-max-wireless-gaming-mouse/"],
    ["Fantech Atom 81 Mizu Edition Mechanical Keyboard", "Fantech", 7500, TM + "2024/06/81.png", TMP + "fantech-atom-81-mizu-edition-mechanical/"],
    ["Aula MINI60 HE Wireless Hall Effect Gaming Keyboard", "Aula", 8300, TM + "2026/10/Aula-MINI60-HE-Wireless-Hall-Effect-Gaming-Keyboard-Black_converted.webp", TMP + "aula-mini60-he-wireless-gaming-keyboard-2/"],
    ["Fantech Atom Pro 63 Stellar Edition Mechanical Keyboard", "Fantech", 8500, TM + "2024/10/2-1.png", TMP + "fantech-atom-pro-63-mercury-stellar-edition/"],
    ["Aula F87 Pro TKL Wireless RGB Mechanical Gaming Keyboard", "Aula", 10900, TM + "2026/12/AULA-F87-PRO-TKL_converted.webp", TMP + "buy-aula-f87-pro-mechanical-gaming-keybord/"],
    ["Fantech Atom Pro 83 Mercury Stellar Edition Mechanical Gaming Keyboard", "Fantech", 12500, TM + "2024/10/Fantech-Atom-Pro-83-Mercury-Stellar-Edition-Mechanical-Gaming-Keyboard_converted.webp", TMP + "fantech-atom-pro-83-mercury-stellar-edition/"],
    ["Attack Shark K86 Wireless Mechanical Gaming Keyboard", "Attack Shark", 15000, TM + "2025/04/Untitled-design-17_converted.webp", TMP + "buy-attack-shark-k86-wireless-mechanical/"],
  ]),
  ...group("air-conditioners", [
    ["Haier HSU-13HFC Triple Inverter 1.0 Ton AC", "Haier", 112000, PH + "haier-hsu-13hfc-triple-inverter-1-0-ton-air-conditioner_d3e1bc8d-9dd5-4577-b178-2b9193c329a2.webp?v=1781311457", PHP + "haier-hsu-13hfc-triple-series-1-0-ton-inverter-air-conditioner"],
    ["Haier HSU-13HFAB-G T3 Inverter 1.0 Ton AC", "Haier", 126000, PH + "haier-hsu-13hfab-g-t3-inverter-1-0-ton-air-conditioner.webp?v=1781262751", PHP + "haier-hsu-13hfab-g-t3-series-1-0-ton-inverter-air-conditioner"],
    ["Haier HSU-13HFS Super T3 Pro 1.0 Ton Inverter AC", "Haier", 126000, PH + "haier-hsu-13hfs-super-t3-pro-1-0-ton-inverter-ac_dd969a9f-b453-4e72-8333-8383bcf4752c.webp?v=1781397999", PHP + "haier-hsu-13hfs-super-t3-pro-1-0-ton-inverter-ac"],
    ["Haier HSU-14HFTEX T3 1.0 Ton Inverter Split AC", "Haier", 134000, PH + "haier-hsu-14hftex-dg-t3-series-1-0-ton-inverter-split-ac_d3b6bc99-4a35-47e4-9fb9-d619037c043c.webp?v=1781311641", PHP + "haier-hsu-14hftex-dg-t3-series-1-0-ton-inverter-split-ac"],
    ["Gree GS-12PIT10W Pular 1.0 Ton Inverter AC", "Gree", 133790, PH + "gree-gs-12pit10w-pular-series-1-ton-inverter-ac.webp?v=1779105066", PHP + "gree-gs-12pit10w-pular-series-1-ton-inverter-ac"],
    ["Gree GS-12PITH11S Pular Plus 1.0 Ton Inverter AC", "Gree", 140480, PH + "gree-gs-12pith11s-pular-plus-series-1-0-ton-inverter-ac_f6da743d-a000-4a2f-a0c6-e0a14cd535dd.webp?v=1779239478", PHP + "gree-gs-12pith11s-pular-plus-series-1-0-ton-inverter-ac"],
    ["Gree Airy Pro GS-12AITH24S T3 1.0 Ton Inverter Split AC", "Gree", 217480, PH + "gree-airy-pro-gs-12aith24s-t3-1-0-ton-t3-inverter-split-ac_11c041b3-0c88-47e4-8d77-af03842b564f.webp?v=1779152146", PHP + "gree-airy-pro-gs-12aith24s-t3-1-0-ton-t3-inverter-split-ac"],
    ["Gree Airy Pro GS-24AITH24S T3 2.0 Ton Inverter Split AC", "Gree", 329060, PH + "gree-airy-pro-gs-24aith24s-t3-2-0-ton-inverter-split-ac_1fde313b-37b3-44a3-bf93-2737b76b9fa2.webp?v=1779152214", PHP + "gree-airy-pro-gs-24aith24s-t3-2-0-ton-inverter-split-ac"],
  ]),
  ...group("televisions", [
    ["Candy C32H5X 32-inch Google TV (Bezel-less)", "Candy", 41499, SW("files/candy-32.png?v=1784979485"), SWP + "candy-the-italian-style-by-haier-32-c32h5x-google-tv-bazel-less"],
    ["Dawlance 32-inch Kore Series Google TV", "Dawlance", 45499, SW("files/32-kore.png?v=1769766646"), SWP + "dawlance-32-kore-series-google-tv-latest-model"],
    ["Candy C43H5X 43-inch Google TV (Bezel-less)", "Candy", 63999, SW("files/candy-43.png?v=1784979745"), SWP + "candy-the-italian-style-by-haier-new-launch-43-c43h5x-google-tv-bazel-less"],
    ["Dawlance 43-inch Kore FHD Google LED TV", "Dawlance", 78999, SW("files/32-kore.png?v=1769766646"), SWP + "dawlance-43-43-kore-fhd-google-tv-led-led-tv"],
    ["Dawlance 55-inch PrisMAX QLED Google TV", "Dawlance", 105999, SW("files/prisamax.png?v=1784981166"), SWP + "dawlance-55inch-prismax-qled-google-tv-55-qled"],
    ["Dawlance 55-inch Canvas X 4K UHD Google LED TV", "Dawlance", 106999, SW("files/canvas-x-50_5e234dd8-4690-4fe5-8fc7-ae39aa114a75.png?v=1795600469"), SWP + "dawlance-55-inch-canvas-x-uhd-google-led-tv"],
  ]),
  ...group("mobile-phones", [
    ["Infinix Smart 20 (4GB RAM, 128GB)", "Infinix", 48499, SW("files/smart-20-2.png?v=1780129107"), SWP + "infinix-smart-20-128gb-4gb-ram"],
    ["Infinix Hot 60i (6GB RAM, 128GB)", "Infinix", 58499, SW("files/60i-1.png?v=1757920142"), SWP + "infinix-hot-60i-128gb-6gb-ram"],
    ["Tecno Spark 50 (6GB RAM, 128GB)", "Tecno", 60999, SW("files/s50-2.png?v=1780128691"), SWP + "tecno-spark-50-128gb-6gb-ram"],
    ["Infinix Note 60 Edge 5G (8GB RAM, 256GB)", "Infinix", 97999, SW("files/edge-5.png?v=1777357073"), SWP + "infinix-note-60-edge-5g-256gb-8gb-ram"],
    ["Infinix Note 60 Pro (8GB RAM, 256GB)", "Infinix", 136999, SW("files/60-pro-4.png?v=1777357628"), SWP + "infinix-note-60-pro-8gb-256gb"],
  ]),
  ...group("refrigerators", [
    ["Dawlance 9101 Single Door Mini Refrigerator 4 cu ft", "Dawlance", 41999, SW("files/9101-Single-Door-White.png?v=1795867315"), SWP + "dawlance-9101-single-door-mini-refrigerator-4-cubic-feet-bedroom-size-1"],
    ["Haier HRF-186EBS E-Star Double Door Refrigerator 6.5 cu ft", "Haier", 48999, SW("files/186-EBS.jpg?v=1776870666"), SWP + "haier-hrf-186ebs-e-star-double-door-6-5-cft"],
    ["Haier HRF-246 IPPA Two Door Inverter Refrigerator", "Haier", 72999, SW("files/haier-246-ipppa.png?v=1791977859"), SWP + "haier-two-door-inverter-refrigerator-model-hrf-246-ippa"],
    ["Homage 47332 GD Glass Door Double Door Refrigerator 9 cu ft", "Homage", 72999, SW("files/47222.png?v=1785221634"), SWP + "homage-refrigerator-47332-gd-glass-door-double-door-refrigerator-9cft"],
    ["Dawlance 9191 Acce Coral Red Refrigerator 16 cu ft", "Dawlance", 99999, SW("files/9178-ace-corel.png?v=1754727043"), SWP + "dawlance-9191-refrigerator-acce-coral-red-16-cubic-feet-hybrid-cooling-technology-6-days-longest-colling-retention"],
    ["Dawlance 91999 Acce Pro Inverter Double Door Refrigerator 20 cu ft (Crimson Red)", "Dawlance", 118999, SW("files/91999-ace-pro.png?v=1790595526"), SWP + "dawlance-91999-acce-pro-inverter-refrigerator-crimson-red-20-cu-ft-lvs-direct-cool-energy-saving-double-door"],
    ["Dawlance 91999 Avante+ IoT Double Door Refrigerator 20 cu ft (Silky Black)", "Dawlance", 132999, SW("files/Dawlance_91999_Avante_IoT_Silky_Black_Double_Door_Refrigerator_-_20_CFT.png?v=1790063546"), SWP + "dawlance-91999-avante-iot-silky-black-double-door-refrigerator-20-cft"],
    ["Dawlance DMD-7951 INOX No Frost Inverter Refrigerator", "Dawlance", 209999, SW("files/DAWLANCE_NO_FROST_INVERTER_REFRIGERATOR_Model_DMD-7951_INOX.png?v=1792058874"), SWP + "dawlance-no-frost-inverter-refrigerator-model-dmd-7951-inox"],
    ["Samsung RT42CG6420S9 411L No Frost Top Mount Refrigerator", "Samsung", 254999, SW("files/samsung-ref.png?v=1793356599"), SWP + "samsung-rt42cg6420s9rt-411-l-no-frost-top-mount-refrigerator-with-optimal-fresh"],
  ]),
  ...group("washing-machines", [
    ["Kenwood KWM-899W 8kg Single Tub Washing Machine", "Kenwood", 21999, SW("files/890.jpg?v=1751463965"), SWP + "kenwood-8kg-single-tub-washing-machine-kwm-899w"],
    ["PEL PWMS 8050 8kg Washing Machine", "PEL", 23499, SW("files/pel-8050.jpg?v=1754730264"), SWP + "pel-washing-machine-pwms-8050-8kg"],
    ["Dawlance DW 10095 10kg Twin Tub Washing Machine", "Dawlance", 30999, SW("files/10095.png?v=1791442869"), SWP + "dawlance-dw-10095-10-kg-twin-tub-washing-machine-1"],
    ["Homage HWM-49102 GD 10kg Twin Tub Washing Machine", "Homage", 30999, SW("files/49102gd.png?v=1795855133"), SWP + "homage-twin-tub-washing-machine-hwm-49102-gd-10kg"],
    ["Dawlance DWT 255 8kg Top Load Automatic Washing Machine", "Dawlance", 53499, SW("files/dawlance-255.png?v=1785143902"), SWP + "dawlance-dwt-255-top-load-washing-machine-8kg-1"],
    ["Haier HW80-BP12929S6 8kg Front Load Automatic Washing Machine", "Haier", 144999, SW("files/HW80-BP12929S6.png?v=1796375942"), SWP + "haier-8kg-fully-automatic-front-load-hw-80-bp12929s6"],
    ["Haier HW120-BP12357S8 12kg Front Load Automatic Washing Machine", "Haier", 164999, SW("files/HAIER-10KG-AUTOMATIC-FRONT-LOAD-WASHING-MACHINE-Model-HW100-BP12357S8.png?v=1785913999"), SWP + "haier-12kg-automatic-front-load-washing-machine-model-hw120-bp12357s8"],
    ["LG F2Y1VYP6J 9kg Front Load Inverter Washing Machine with Steam", "LG", 196999, SW("files/LG-F2Y1VYP6J.jpg?v=1796408394"), SWP + "lg-f2y1vyp6j-9-kg-front-load-washing-machine-inverter-dd-steam"],
    ["LG F2V5PGPT2 8.5kg Front Load Inverter Washer and Dryer", "LG", 225999, SW("files/LG-F2V5PGP2T.jpg?v=1796408662"), SWP + "lg-8-5kg-front-load-automatic-inverter-washer-dryer-f2v5pgpt2"],
  ]),
  ...group("fans", [
    ["E-Lite Velocity Fan EVF-08", "E-Lite", 7409, SW("products/e-lite_velocity_fan_evf-08.jpg?v=1754727701"), SWP + "e-lite-velocity-fan-evf-08"],
    ["Itel IF AC16 16-inch Electric Fan (White)", "Itel", 9899, SW("files/white-lite.png?v=1769495781"), SWP + "itel-electric-fan-16-if-ac16-white"],
    ["E-Lite Velocity Fan EVF-20 (Black)", "E-Lite", 14399, SW("products/evf-20.jpg?v=1754727699"), SWP + "e-lite-velocity-fan-evf-20-black"],
    ["Anex AG-9087 Deluxe Tower Fan and Air Cooler", "Anex", 20766, SW("files/ANEX_Deluxe_Tower_Fan_Air_Cooler_AG-9087_New.jpg?v=1783534344"), SWP + "anex-deluxe-tower-fan-air-cooler-ag-9087"],
    ["Sogo JPN 650 R Rechargeable Fan", "Sogo", 21399, SW("files/650r-2.jpg?v=1736154612"), SWP + "sogo-rechargeable-fan-jpn-650-r"],
    ["E-Lite ETF-002 38-inch Tower Fan (Black)", "E-Lite", 25499, SW("files/et002.jpg?v=1754727692"), SWP + "etf-002-tower-fan-38-inch-black"],
  ]),
  ...group("small-appliances", [
    ["Gaba National GN-1155 Handy Garment Steamer", "Gaba National", 7499, SW("files/1155.png?v=1754727783"), SWP + "gaba-national-handy-garment-steamer-gn-1155"],
    ["Westpoint WF-1253 Deluxe Handy Garment Steamer", "Westpoint", 8400, SW("files/1253.png?v=1764223869"), SWP + "westpoint-deluxe-handy-garment-steamer-wf-1253"],
    ["Westpoint WF-1353 Professional Handy Garment Steamer", "Westpoint", 8562, SW("files/1353.png?v=1757058562"), SWP + "westpoint-professional-handy-garment-steamer-wf-1353"],
    ["Gaba National GN-1159 Garment Steamer", "Gaba National", 17628, SW("files/Gaba-National-Garment-Steamer-GN-1159.jpg?v=1754727774"), SWP + "gaba-national-garment-steamer-gn-1159"],
    ["Braun TexStyle 5 TS 510 Steam Iron (White)", "Braun", 24224, SW("files/510.png?v=1754736154"), SWP + "braun-texstyle-5-steam-iron-ts-510-white-made-in-hungary"],
  ]),
  ...group("kitchen", [
    ["Haier HGL-20 Solo Microwave Oven 20L", "Haier", 16200, PH + "haier-hgl-20-solo-series-microwave-oven2_fd3ac1c1-8ddf-467c-b9ec-e6fe8421637b.webp?v=1748305745", PHP + "haier-hgl-20-solo-series-microwave-oven"],
    ["Dawlance DW-210 Solo Heating Microwave Oven", "Dawlance", 18840, PH + "dawlance-dw-210-solo-heating-microwave-oven_ab3e7d9f-9e3e-4daa-90ae-96fcf7345a84.webp?v=1748910825", PHP + "dawlance-dw-210-solo-heating-microwave-oven"],
    ["Dawlance DW-220 Solo Heating Microwave Oven", "Dawlance", 19200, PH + "dawlance-dw-220-solo-heating-microwave-oven1_19661ae3-4dd7-4f20-bf73-0df2051ca9cb.webp?v=1748910927", PHP + "dawlance-dw-220-solo-heating-microwave-oven"],
    ["Gaba National GNO-2138 Electric Oven", "Gaba National", 26400, PH + "gaba-national-gno-2138-electric-oven.webp?v=1745389897", PHP + "gaba-gno-2138-electric-oven"],
    ["Anex AG-9028 Deluxe Microwave Oven", "Anex", 26540, PH + "anex-ag-9028-microwave-oven_3a087930-a64c-4623-a792-43baadeade20.webp?v=1747312075", PHP + "anex-ag-9028-microwave-oven"],
    ["Anex AG-9031 Deluxe Digital Microwave Oven", "Anex", 39850, PH + "anex-ag-9031-microwave-oven_d07a8a95-809d-44cf-8cb9-ec9b42269d3d.webp?v=1747312087", PHP + "anex-ag-9031-microwave-oven"],
    ["Gaba National GNO-2148 Electric Oven", "Gaba National", 43800, PH + "gaba-national-gno-2148-electric-oven.webp?v=1745389867", PHP + "gaba-gno-2148-electric-oven"],
    ["Haier HGL-30100 Convection Microwave Oven 30L", "Haier", 45600, PH + "haier-hgl-30100-grill-series-microwave-oven_16f95507-78ab-45ea-beed-8eca2d876c0a.webp?v=1748305688", PHP + "haier-hgl-30100-grill-series-microwave-oven"],
    ["Dawlance DW-530 AF Air Fryer Microwave Oven", "Dawlance", 50400, PH + "dawlance-dw-530-af-air-fryer-microwave-oven_75622bda-46aa-4266-a887-05dd2310cb10.webp?v=1748910948", PHP + "dawlance-dw-530-af-air-fryer-microwave-oven"],
    ["Dawlance WD-1060 Water Dispenser", "Dawlance", 39000, PH + "dawlance-wd-1060-water-dispenser-without-refrigerator_beba115d-e768-45c1-9c62-f6fa23c4806a.webp?v=1747873724", PHP + "dawlance-wd-1060-water-dispenser-without-refrigerator"],
    ["Orient Icon 3 Taps Water Dispenser", "Orient", 39000, PH + "orient-icon-3-taps-water-dispenser1_f53434a3-a207-4613-b849-fcc9cd856430.webp?v=1748046610", PHP + "orient-icon-3-taps-water-dispenser-1"],
    ["Super Asia HC-54G Water Dispenser", "Super Asia", 39600, PH + "super-asia-hc-54g-water-dispenser_c4e607f0-be47-44a1-9526-c740ef6e9bb8.webp?v=1748305346", PHP + "super-asia-hc-54g-water-dispenser"],
    ["Dawlance WD-1060 Water Dispenser with Refrigerator", "Dawlance", 43200, PH + "dawlance-wd-1060-water-dispenser-with-refrigerator_c0cb0f66-0e3f-4034-a35b-380305509a2d.webp?v=1747873748", PHP + "dawlance-wd-1060-water-dispenser-with-refrigerator"],
    ["Dawlance WD-1051 Glass Door Water Dispenser", "Dawlance", 45600, PH + "dawlance-wd-1051-glass-door-water-dispenser_389725ff-00b4-4251-b7b0-393d6457c682.webp?v=1770253306", PHP + "dawlance-wd-1051-glass-door-water-dispenser"],
    ["Dawlance DBD-1035 Bottom Load Glass Door Water Dispenser", "Dawlance", 55200, PH + "dawlance-dbd-1035-bottom-load-glass-door-water-dispenser_d2174485-0c76-4f0d-8e72-9966a25596ef.webp?v=1747873604", PHP + "dawlance-dbd-1035-bottom-load-glass-door-water-dispenser"],
    ["Haier HAF50MB 5L Air Fryer 1500W", "Haier", 17499, SW("files/50mb.png?v=1777124761"), SWP + "haier-air-fryer-haf50mb-5-liter-1500w-1"],
    ["Philips NA110/00 1000 Series 3.2L Air Fryer", "Philips", 20999, SW("files/NA110.png?v=1754730362"), SWP + "philips-1000-series-air-fryer-1300w-3-2-liter-capacity-na110-00"],
    ["Westpoint WF-7253 Deluxe Air Fryer", "Westpoint", 22816, SW("files/westpoint-7253-airfrer.jpg?v=1796145488"), SWP + "westpoint-deluxe-air-fryer-wf-7253"],
    ["Philips NA120/00 4.2L Air Fryer", "Philips", 26499, SW("files/NA120_78dd601d-d326-45de-b8a2-21a22479c772.png?v=1768210223"), SWP + "philips-air-fryer-na120-00-uses-up-to-90-less-fat-1500w-4-2-liter-with-rapid-air-technology-1"],
    ["Anex AG-2187 Electric Pressure Cooker", "Anex", 26844, SW("files/ANEX_Electric_Pressure_Cooker_AG-2187.png?v=1795779739"), SWP + "anex-electric-pressure-cooker-ag-2187"],
    ["Kenwood HFP76 7.5L XXXL Air Fryer", "Kenwood", 33999, SW("files/hfp76.jpg?v=1793805190"), SWP + "kenwood-hfp76-xxxl-7-5-liter-air-fryer"],
    ["Kenwood HFP70 8L Digital Twin Air Fryer", "Kenwood", 50999, SW("files/Kenwood-HFP-70BK-Air-Fryer.png?v=1792476312"), SWP + "kenwood-digital-twin-air-fryer-hfp70-000bk-4l-4l-capacity"],
  ]),
];
