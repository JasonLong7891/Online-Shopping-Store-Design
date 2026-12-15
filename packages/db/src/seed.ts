/**
 * Fills the database with realistic sample data: 3 Lahore stores, 16 products, 8 vendors,
 * 40 customers, ~4 months of sales (cash and installments), expenses, monthly dues and cameras.
 * Run: pnpm db:seed   (it wipes existing data first)
 */
import { sql, eq, and } from "drizzle-orm";
import { db } from "./client";
import * as t from "./schema";
import { createSale, recordInstallmentPayment, SaleError } from "./queries";
import { hashPassword } from "@store/core/server";
import { toISO, addDays, addMonths, minDownPayment, PLAN_MONTHS } from "@store/core";

let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const between = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

const DAYS = 120;
const TODAY = toISO(new Date());
const START = addDays(TODAY, -DAYS);

async function main() {
  // The seed wipes every table. Never let it run against a live store by accident.
  if (process.env.NODE_ENV === "production" && process.env.SEED_CONFIRM !== "wipe-and-load-sample-data") {
    console.error("Refusing to seed in production. Set SEED_CONFIRM=wipe-and-load-sample-data if you really want sample data.");
    process.exit(1);
  }
  console.log("Wiping tables…");
  await db.execute(sql`truncate table audit_log, camera_access_log, cameras, due_payments, recurring_dues, expenses, returns, follow_ups,
    payments, installment_schedule, installment_plans, sale_items, sales, customers, vendor_payments, purchase_items, purchases, vendors,
    stock_movements, store_stock, products, categories, user_store_access, users, stores, settings restart identity cascade`);
  await db.execute(sql`alter sequence invoice_seq restart with 18001; alter sequence plan_seq restart with 1; alter sequence po_seq restart with 1`);

  const stores = await db.insert(t.stores).values([
    { code: "GUL", name: "Gulberg", city: "Lahore", address: "Main Boulevard, Gulberg III", phone: "042-35700001", fbrPosId: "128001" },
    { code: "DHA", name: "DHA Phase 5", city: "Lahore", address: "Commercial Area, DHA Phase 5", phone: "042-35700002", fbrPosId: "128002" },
    { code: "JHR", name: "Johar Town", city: "Lahore", address: "Khayaban-e-Firdousi, Johar Town", phone: "042-35700003", fbrPosId: "128003" },
  ]).returning();
  const weight = [1.0, 0.75, 0.4];

  const pw = await hashPassword("owner1234");
  const staffPw = await hashPassword("staff1234");
  const users = await db.insert(t.users).values([
    { name: "Jason Long", email: "owner@yourstore.pk", passwordHash: pw, role: "owner" },
    { name: "Sara Malik", email: "sara@yourstore.pk", passwordHash: staffPw, role: "manager" },
    { name: "Imran Shah", email: "imran@yourstore.pk", passwordHash: staffPw, role: "manager" },
    { name: "Ayesha Khan", email: "ayesha@yourstore.pk", passwordHash: staffPw, role: "cashier" },
    { name: "Bilal Ahmed", email: "bilal@yourstore.pk", passwordHash: staffPw, role: "cashier" },
    { name: "Hamza Ali", email: "hamza@yourstore.pk", passwordHash: staffPw, role: "cashier" },
  ]).returning();
  await db.insert(t.userStoreAccess).values([
    { userId: users[1].id, storeId: stores[0].id }, { userId: users[2].id, storeId: stores[1].id }, { userId: users[2].id, storeId: stores[2].id },
    { userId: users[3].id, storeId: stores[0].id }, { userId: users[4].id, storeId: stores[1].id }, { userId: users[5].id, storeId: stores[2].id },
  ]);
  const cashierFor = [users[3].id, users[4].id, users[5].id];

  const cats = await db.insert(t.categories).values([
    { name: "Televisions", slug: "televisions", icon: "📺", sort: 1 }, { name: "Mobile phones", slug: "mobile-phones", icon: "📱", sort: 2 },
    { name: "Air conditioners", slug: "air-conditioners", icon: "🌀", sort: 3 }, { name: "Refrigerators", slug: "refrigerators", icon: "❄️", sort: 4 },
    { name: "Washing machines", slug: "washing-machines", icon: "🧺", sort: 5 }, { name: "Laptops", slug: "laptops", icon: "💻", sort: 6 },
    { name: "Kitchen", slug: "kitchen", icon: "🍳", sort: 7 }, { name: "Small appliances", slug: "small-appliances", icon: "🔌", sort: 8 },
    { name: "Audio", slug: "audio", icon: "🔊", sort: 9 },
  ]).returning();
  const cat = (slug: string) => cats.find((c) => c.slug === slug)!.id;

  type P = [sku: string, name: string, brand: string, cat: string, cost: number, price: number, reorder: number, rqty: number, wm: number, wd: string, img: string, inst: boolean, pop: number, specs: Record<string, string>];
  const P: P[] = [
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
    ["P011", "Pak Fan Ceiling Fan 56\"", "Pak Fan", "small-appliances", 7200, 9800, 10, 30, 24, "Motor 2 years", "💨", false, 2.2, { Size: "56 inch", Motor: "Copper winding" }],
    ["P012", "Midea Water Dispenser", "Midea", "kitchen", 21000, 27500, 3, 6, 12, "Compressor 1 year", "🚰", false, 0.4, { Type: "Hot and cold, 3 taps" }],
    ["P013", "Philips Steam Iron", "Philips", "small-appliances", 4200, 5900, 8, 20, 24, "Replacement within 2 years", "👕", false, 1.1, { Power: "2200W" }],
    ["P014", "Panasonic Blender 1.5L", "Panasonic", "small-appliances", 6800, 8900, 6, 12, 24, "Motor 2 years", "🥤", false, 0.6, { Capacity: "1.5 litres" }],
    ["P015", "LG Vacuum Cleaner", "LG", "small-appliances", 16500, 21900, 3, 5, 24, "Motor 2 years", "🧹", false, 0.25, { Power: "2000W", Type: "Bagless" }],
    ["P016", "Sony Soundbar 2.1", "Sony", "audio", 26000, 33900, 3, 5, 12, "Brand warranty, 1 year", "🔊", false, 0.15, { Output: "320W", Connectivity: "Bluetooth, HDMI ARC" }],
  ];
  const slug = (s: string) => s.toLowerCase().replace(/["'.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const products = await db.insert(t.products).values(P.map((p) => ({
    sku: p[0], name: p[1], slug: slug(p[1]), brand: p[2], categoryId: cat(p[3]), costPrice: p[4], salePrice: p[5], reorderLevel: p[6], reorderQty: p[7],
    warrantyMonths: p[8], warrantyDetails: p[9], image: p[10], installmentEligible: p[11], specs: p[13],
    description: `${p[1]} with official ${p[2]} warranty. ${p[9]}. Free delivery and installation in Lahore.`,
  }))).returning();
  const pop = new Map(products.map((p, i) => [p.id, P[i][12]]));

  const vendors = await db.insert(t.vendors).values([
    { name: "Prime Electronics Distributors", city: "Karachi", mainCompany: "Samsung", contactPerson: "Imran Shah", phone: "0300-1112233", defaultTerms: "credit", creditDays: 30 },
    { name: "Global Home Appliances Co.", city: "Lahore", mainCompany: "Haier", contactPerson: "Sara Malik", phone: "0321-4445566", defaultTerms: "credit", creditDays: 45 },
    { name: "Cool Air Traders", city: "Dubai", mainCompany: "Gree", contactPerson: "Omar Haddad", phone: "+971-50-1234567", defaultTerms: "cash", creditDays: 0 },
    { name: "Digital World Wholesale", city: "Shenzhen", mainCompany: "Xiaomi", contactPerson: "Li Wei", phone: "+86-138-0000-1111", defaultTerms: "credit", creditDays: 30 },
    { name: "Kitchen Pro Supplies", city: "Lahore", mainCompany: "Philips", contactPerson: "Ayesha Khan", phone: "0333-7778899", defaultTerms: "cash", creditDays: 0 },
    { name: "Metro Tech Imports", city: "Islamabad", mainCompany: "Dell", contactPerson: "Bilal Ahmed", phone: "0345-2223344", defaultTerms: "credit", creditDays: 60 },
    { name: "Vision Plus Electronics", city: "Karachi", mainCompany: "LG", contactPerson: "Hamza Ali", phone: "0301-5556677", defaultTerms: "credit", creditDays: 30 },
    { name: "Sound & Kitchen Hub", city: "Faisalabad", mainCompany: "Panasonic", contactPerson: "Nadia Riaz", phone: "0312-8889900", defaultTerms: "cash", creditDays: 0 },
  ]).returning();
  const brandVendor: Record<string, number> = { Samsung: 0, Haier: 1, Midea: 1, Gree: 2, Xiaomi: 3, Philips: 4, "Pak Fan": 4, Dell: 5, LG: 6, Panasonic: 7, Sony: 7 };

  // Opening stock
  const stock = new Map<string, number>();
  const key = (s: number, p: number) => `${s}:${p}`;
  const openRows = [];
  for (const [si, s] of stores.entries()) for (const p of products) {
    const q = Math.max(2, Math.round(p.reorderQty * weight[si] * 1.2));
    stock.set(key(s.id, p.id), q);
    openRows.push({ storeId: s.id, productId: p.id, qty: q });
  }
  await db.insert(t.storeStock).values(openRows);
  await db.insert(t.stockMovements).values(openRows.map((r) => ({ storeId: r.storeId, productId: r.productId, qtyChange: r.qty, reason: "opening" as const, ref: "Opening stock", createdAt: new Date(START) })));

  const firsts = ["Ali", "Fatima", "Ahmed", "Zainab", "Usman", "Hira", "Kamran", "Sana", "Tariq", "Maryam", "Faisal", "Rabia", "Junaid", "Amna", "Shahid", "Iqra", "Waqas", "Noor", "Adeel", "Saba", "Hassan", "Mehwish", "Naveed", "Komal", "Asad", "Bushra", "Rizwan", "Anum", "Saad", "Mahnoor", "Danish", "Kiran", "Fahad", "Lubna", "Yasir", "Areeba", "Zubair", "Sadia", "Omer", "Hina"];
  const lasts = ["Khan", "Ahmed", "Malik", "Hussain", "Raza", "Iqbal", "Butt", "Sheikh", "Qureshi", "Chaudhry"];
  const custPw = await hashPassword("customer1234");
  const customers = await db.insert(t.customers).values(firsts.map((f, i) => ({
    name: `${f} ${lasts[i % 10]}`, phone: `03${between(0, 4)}${between(0, 9)}${String(1000000 + i * 7919).slice(0, 7)}`,
    cnic: `35202-${between(1000000, 9999999)}-${between(1, 9)}`, city: "Lahore", address: `House ${between(1, 300)}, Block ${pick(["A", "B", "C", "D", "E"])}`,
    monthlyIncome: between(6, 30) * 10000, passwordHash: i === 0 ? custPw : null,
  }))).returning();
  // Demo customer account for the shop
  await db.update(t.customers).set({ phone: "03001234567", name: "Hira Malik" }).where(eq(t.customers.id, customers[0].id));
  customers[0].phone = "03001234567";

  // Day-by-day simulation
  let poCount = 0;
  const methods = ["cash", "cash", "cash", "card", "jazzcash", "easypaisa", "raast"] as const;
  let saleCount = 0, planCount = 0;
  for (let d = 0; d <= DAYS; d++) {
    const day = addDays(START, d);
    for (const [si, store] of stores.entries()) {
      // Restock when low (arrives same day for simplicity)
      for (const p of products) {
        const k = key(store.id, p.id);
        if ((stock.get(k) ?? 0) <= p.reorderLevel && !(p.sku === "P007" && si === 0 && d > DAYS - 20) && !(p.sku === "P002" && d > DAYS - 25)) {
          const vi = brandVendor[p.brand]; const v = vendors[vi];
          const qty = Math.max(2, Math.round(p.reorderQty * weight[si]));
          const unitCost = Math.round(p.costPrice * (0.97 + rnd() * 0.05) / 10) * 10;
          const total = qty * unitCost;
          const mode = v.defaultTerms === "credit" && rnd() < 0.75 ? "credit" : "cash";
          const age = DAYS - d;
          const paid = mode === "cash" ? total : age > v.creditDays + 10 ? (rnd() < 0.1 ? Math.round(total * 0.6 / 100) * 100 : total) : Math.round(total * pick([0, 0.25, 0.5]) / 100) * 100;
          poCount++;
          const [po] = await db.insert(t.purchases).values({
            poNumber: `PO-${String(poCount).padStart(4, "0")}`, storeId: store.id, vendorId: v.id, date: day, mode, total, amountPaid: paid,
            dueDate: mode === "credit" ? addDays(day, v.creditDays) : day, createdAt: new Date(day),
          }).returning();
          await db.insert(t.purchaseItems).values({ purchaseId: po.id, productId: p.id, qty, unitCost, yearOfManufacture: rnd() < 0.7 ? Number(day.slice(0, 4)) : Number(day.slice(0, 4)) - 1, warrantyMonths: p.warrantyMonths, warrantyDetails: p.warrantyDetails });
          if (paid > 0) await db.insert(t.vendorPayments).values({ purchaseId: po.id, date: day, amount: paid, method: mode === "cash" ? "cash" : "bank_transfer" });
          await db.update(t.storeStock).set({ qty: sql`${t.storeStock.qty} + ${qty}` }).where(and(eq(t.storeStock.storeId, store.id), eq(t.storeStock.productId, p.id)));
          await db.insert(t.stockMovements).values({ storeId: store.id, productId: p.id, qtyChange: qty, reason: "purchase", ref: po.poNumber, createdAt: new Date(day) });
          stock.set(k, (stock.get(k) ?? 0) + qty);
        }
      }
      // Sales
      for (const p of products) {
        const lam = (pop.get(p.id)! * weight[si]) / 7;
        let n = 0; for (let i = 0; i < 3; i++) if (rnd() < lam / 3) n++;
        for (let i = 0; i < n; i++) {
          const k = key(store.id, p.id);
          if ((stock.get(k) ?? 0) < 1) break;
          const inst = p.installmentEligible && rnd() < 0.38;
          const cust = inst || rnd() < 0.35 ? pick(customers) : null;
          const hour = between(11, 21), min = between(0, 59);
          const at = new Date(`${day}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00`);
          if (at > new Date()) continue;
          const down = inst ? Math.ceil(Math.max(minDownPayment(p.salePrice), p.salePrice * pick([0.3, 0.35, 0.4, 0.5])) / 100) * 100 : 0;
          try {
            await createSale({
              storeId: store.id, channel: rnd() < 0.15 ? "online" : "pos", customerId: cust?.id ?? null,
              lines: [{ productId: p.id, qty: 1, serialNumber: `${p.sku}-${between(10000, 99999)}` }],
              method: pick(methods), userId: cashierFor[si], date: at,
              installment: inst ? { downPayment: down, months: pick(PLAN_MONTHS), guarantorName: `${pick(firsts)} ${pick(lasts)}`, guarantorCnic: `35202-${between(1000000, 9999999)}-${between(1, 9)}`, guarantorPhone: `0300${between(1000000, 9999999)}` } : null,
            }, { skipFbr: true });
            stock.set(k, (stock.get(k) ?? 0) - 1);
            saleCount++; if (inst) planCount++;
          } catch (e) { if (!(e instanceof SaleError)) throw e; }
        }
      }
      // Daily expenses
      for (const [c, lo, hi, pr] of [["Tea & refreshments", 300, 1200, 0.9], ["Transport & delivery", 800, 4500, 0.5], ["Cleaning & supplies", 300, 1500, 0.3], ["Repairs & maintenance", 1500, 9000, 0.06], ["Stationery & printing", 200, 1800, 0.15], ["Marketing & ads", 2000, 15000, 0.05]] as const) {
        if (rnd() < pr * weight[si]) await db.insert(t.expenses).values({ storeId: store.id, date: day, category: c, description: c, amount: Math.round(between(lo, hi) / 10) * 10, paidVia: rnd() < 0.8 ? "cash" : "bank_transfer", createdBy: cashierFor[si] });
      }
    }
  }
  // Mark historical sales as reported to FBR (mock numbers), keep today's last 2 pending to show the retry queue
  await db.execute(sql`update sales set fbr_status = 'synced', fbr_attempts = 1, fbr_invoice_number = (select fbr_pos_id from stores where stores.id = sales.store_id) || lpad((id * 7919 % 1000000000)::text, 9, '0')`);

  // Installment collections: most customers pay on time, some are late or stop paying
  const plans = await db.select().from(t.installmentPlans);
  for (const pl of plans) {
    const sched = await db.select().from(t.installmentSchedule).where(eq(t.installmentSchedule.planId, pl.id));
    const r = rnd();
    const stopAfter = r < 0.12 ? between(0, Math.max(0, pl.months - 2)) : r < 0.25 ? -2 : 99;
    for (const row of sched.sort((a, b) => a.number - b.number)) {
      if (row.dueDate >= TODAY) break;
      if (stopAfter >= 0 && row.number > stopAfter) break;
      if (stopAfter === -2 && row.dueDate >= addDays(TODAY, -35)) break; // missed the last one
      const paidOn = addDays(row.dueDate, between(-3, 4));
      await recordInstallmentPayment(pl.id, row.amount, pick(["cash", "jazzcash", "easypaisa", "raast"] as const), cashierFor[stores.findIndex((s) => s.id === pl.storeId)], undefined, new Date(paidOn < TODAY ? paidOn : row.dueDate));
    }
  }
  const late = await db.select({ id: t.installmentPlans.id }).from(t.installmentPlans).limit(30);
  for (const p of late.slice(0, 12)) await db.insert(t.followUps).values({ planId: p.id, kind: "whatsapp", note: "Automatic reminder sent 3 days before due date", createdAt: new Date(addDays(TODAY, -between(2, 12))) });

  // Monthly dues for each store (last 4 months + this month)
  const dueDefs = [["Shop rent", "rent", "Landlord", 180000, 5], ["Electricity bill", "bills", "LESCO", 65000, 10], ["Gas & water bill", "bills", "SNGPL / WASA", 6000, 12], ["Internet & phone", "bills", "PTCL", 6500, 15],
    ["Salary: store manager", "salaries", "Store manager", 104500, 1], ["Salaries: sales staff (3)", "salaries", "Sales staff", 181500, 1], ["Salary: cashier", "salaries", "Cashier", 60500, 1],
    ["Security service", "services", "Guard services", 40000, 7], ["POS and software", "services", "Software vendor", 8000, 20], ["Generator fuel", "bills", "Fuel station", 15000, 25]] as const;
  for (const [si, s] of stores.entries()) {
    const dues = await db.insert(t.recurringDues).values(dueDefs.map(([item, category, payee, amount, dueDay]) => ({ storeId: s.id, item, category, payee, amount: Math.round(amount * (0.55 + 0.45 * weight[si]) / 100) * 100, dueDay }))).returning();
    for (let m = -4; m <= 0; m++) {
      const month = addMonths(TODAY.slice(0, 7) + "-01", m);
      for (const d of dues) {
        const due = `${month.slice(0, 7)}-${String(d.dueDay).padStart(2, "0")}`;
        const unpaidNow = m === 0 && (due >= TODAY || d.item === "Electricity bill" || d.item === "Security service");
        await db.insert(t.duePayments).values({ dueId: d.id, month, amount: d.amount, paidAmount: unpaidNow ? 0 : d.amount, paidAt: unpaidNow ? null : addDays(due, between(-2, 2)) });
      }
    }
  }

  // Cameras
  const camNames = ["Entrance", "Cash counter 1", "Sales floor: TVs", "Sales floor: phones", "Stockroom", "Parking"];
  for (const [si, s] of stores.entries()) {
    const n = si === 2 ? 4 : 6;
    await db.insert(t.cameras).values(camNames.slice(0, n).map((name, i) => ({ storeId: s.id, name, streamKey: `${s.code.toLowerCase()}-${i + 1}`, sort: i, isOnline: !(si === 2 && i === 3) && !(si === 1 && i === 5) })));
  }

  await db.insert(t.settings).values([
    { key: "min_down_bps", value: 3000 }, { key: "markup_bps", value: { 3: 500, 6: 1000, 9: 1400, 12: 1800 } },
    { key: "store_name", value: "YourStore" },
  ]);
  console.log(`Done: ${stores.length} stores, ${products.length} products, ${poCount} purchases, ${saleCount} sales, ${planCount} installment plans.`);
  console.log("Owner login: owner@yourstore.pk / owner1234   Staff: sara@yourstore.pk / staff1234   Shop customer: 03001234567 / customer1234");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
