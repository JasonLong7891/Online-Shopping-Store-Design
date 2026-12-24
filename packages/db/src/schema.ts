/**
 * Database schema for the multi-store retail platform.
 * Money is stored as whole Pakistani rupees (integer). Rates are basis points (1800 = 18%).
 * Every table holding store-specific data carries store_id, so adding store #2..#N needs no code change.
 */
import { sql } from "drizzle-orm";
import { customType,
  pgTable, pgEnum, serial, integer, text, varchar, boolean, timestamp, date, jsonb,
  primaryKey, uniqueIndex, index, check, pgSequence,
} from "drizzle-orm/pg-core";

export const invoiceSeq = pgSequence("invoice_seq", { startWith: 18001 });
export const planSeq = pgSequence("plan_seq", { startWith: 1 });
export const poSeq = pgSequence("po_seq", { startWith: 1 });

export const roleEnum = pgEnum("role", ["owner", "manager", "cashier"]);
export const purchaseModeEnum = pgEnum("purchase_mode", ["cash", "credit"]);
export const saleChannelEnum = pgEnum("sale_channel", ["pos", "online"]);
export const saleModeEnum = pgEnum("sale_mode", ["full", "installment"]);
export const saleStatusEnum = pgEnum("sale_status", ["pending", "paid", "cancelled", "refunded"]);
export const payMethodEnum = pgEnum("pay_method", ["cash", "card", "jazzcash", "easypaisa", "raast", "bank_transfer"]);
export const fbrStatusEnum = pgEnum("fbr_status", ["pending", "synced", "failed"]);
export const planStatusEnum = pgEnum("plan_status", ["active", "completed", "defaulted", "cancelled"]);
export const followUpEnum = pgEnum("follow_up_kind", ["whatsapp", "sms", "call", "note"]);
export const movementEnum = pgEnum("movement_reason", ["opening", "purchase", "sale", "return", "transfer_in", "transfer_out", "adjustment"]);
export const dueCategoryEnum = pgEnum("due_category", ["rent", "bills", "salaries", "services"]);

const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

// ---------- Stores, staff, access
export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 16 }).notNull().unique(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  fbrPosId: text("fbr_pos_id"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: created(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: created(),
});

/** Managers and cashiers only see the stores listed here. Owners see everything. */
export const userStoreAccess = pgTable("user_store_access", {
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  storeId: integer("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.userId, t.storeId] })]);

// ---------- Catalog and stock
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon").notNull().default("📦"),
  sort: integer("sort").notNull().default(0),
  /** Set for subcategories, e.g. Processors under Computer parts. Top-level categories have none. */
  parentId: integer("parent_id"),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  sku: varchar("sku", { length: 32 }).notNull().unique(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  brand: text("brand").notNull(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  description: text("description").notNull().default(""),
  costPrice: integer("cost_price").notNull(),
  salePrice: integer("sale_price").notNull(),
  reorderLevel: integer("reorder_level").notNull().default(3),
  reorderQty: integer("reorder_qty").notNull().default(5),
  warrantyMonths: integer("warranty_months").notNull().default(12),
  warrantyDetails: text("warranty_details").notNull().default(""),
  installmentEligible: boolean("installment_eligible").notNull().default(true),
  image: text("image").notNull().default("📦"),
  specs: jsonb("specs").$type<Record<string, string>>().notNull().default({}),
  isActive: boolean("is_active").notNull().default(true),
  /** Retailer page the product was collected from (catalogue imports only), for price checks in the admin. */
  sourceUrl: text("source_url"),
  createdAt: created(),
}, (t) => [index("products_category_idx").on(t.categoryId), index("products_brand_idx").on(t.brand)]);

export const storeStock = pgTable("store_stock", {
  storeId: integer("store_id").notNull().references(() => stores.id),
  productId: integer("product_id").notNull().references(() => products.id),
  qty: integer("qty").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.storeId, t.productId] })]);

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  productId: integer("product_id").notNull().references(() => products.id),
  qtyChange: integer("qty_change").notNull(),
  reason: movementEnum("reason").notNull(),
  ref: text("ref"),
  userId: integer("user_id").references(() => users.id),
  createdAt: created(),
}, (t) => [index("stock_mov_store_idx").on(t.storeId, t.createdAt)]);

// ---------- Vendors and purchasing
export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  mainCompany: text("main_company").notNull(),
  contactPerson: text("contact_person").notNull().default(""),
  phone: text("phone").notNull().default(""),
  defaultTerms: purchaseModeEnum("default_terms").notNull().default("cash"),
  creditDays: integer("credit_days").notNull().default(0),
  createdAt: created(),
});

export const purchases = pgTable("purchases", {
  id: serial("id").primaryKey(),
  poNumber: varchar("po_number", { length: 32 }).notNull().unique(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  vendorId: integer("vendor_id").notNull().references(() => vendors.id),
  date: date("date").notNull(),
  mode: purchaseModeEnum("mode").notNull(),
  total: integer("total").notNull(),
  amountPaid: integer("amount_paid").notNull().default(0),
  dueDate: date("due_date").notNull(),
  createdAt: created(),
}, (t) => [check("paid_not_over_total", sql`${t.amountPaid} <= ${t.total}`)]);

export const purchaseItems = pgTable("purchase_items", {
  id: serial("id").primaryKey(),
  purchaseId: integer("purchase_id").notNull().references(() => purchases.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id),
  qty: integer("qty").notNull(),
  unitCost: integer("unit_cost").notNull(),
  yearOfManufacture: integer("year_of_manufacture").notNull(),
  warrantyMonths: integer("warranty_months").notNull(),
  warrantyDetails: text("warranty_details").notNull().default(""),
});

export const vendorPayments = pgTable("vendor_payments", {
  id: serial("id").primaryKey(),
  purchaseId: integer("purchase_id").notNull().references(() => purchases.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  amount: integer("amount").notNull(),
  method: payMethodEnum("method").notNull(),
  createdAt: created(),
});

// ---------- Customers, sales, payments
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  cnic: varchar("cnic", { length: 15 }),
  email: text("email"),
  city: text("city").notNull().default(""),
  address: text("address").notNull().default(""),
  monthlyIncome: integer("monthly_income"),
  passwordHash: text("password_hash"),
  createdAt: created(),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  invoiceNumber: varchar("invoice_number", { length: 32 }).notNull().unique(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  customerId: integer("customer_id").references(() => customers.id),
  channel: saleChannelEnum("channel").notNull(),
  mode: saleModeEnum("mode").notNull(),
  status: saleStatusEnum("status").notNull().default("pending"),
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull().default(0),
  total: integer("total").notNull(),
  /** Sales tax included in total (prices are tax-inclusive). */
  taxIncluded: integer("tax_included").notNull().default(0),
  createdBy: integer("created_by").references(() => users.id),
  fbrInvoiceNumber: text("fbr_invoice_number"),
  fbrStatus: fbrStatusEnum("fbr_status").notNull().default("pending"),
  fbrAttempts: integer("fbr_attempts").notNull().default(0),
  fbrLastError: text("fbr_last_error"),
  createdAt: created(),
}, (t) => [index("sales_store_date_idx").on(t.storeId, t.createdAt)]);

export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull().references(() => sales.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id),
  qty: integer("qty").notNull(),
  unitPrice: integer("unit_price").notNull(),
  unitCost: integer("unit_cost").notNull(),
  serialNumber: text("serial_number"),
}, (t) => [index("sale_items_product_idx").on(t.productId), index("sale_items_sale_idx").on(t.saleId)]);

export const installmentPlans = pgTable("installment_plans", {
  id: serial("id").primaryKey(),
  planNumber: varchar("plan_number", { length: 32 }).notNull().unique(),
  saleId: integer("sale_id").notNull().references(() => sales.id),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  storeId: integer("store_id").notNull().references(() => stores.id),
  cashPrice: integer("cash_price").notNull(),
  downPayment: integer("down_payment").notNull(),
  months: integer("months").notNull(),
  markupBps: integer("markup_bps").notNull(),
  serviceCharge: integer("service_charge").notNull(),
  financedTotal: integer("financed_total").notNull(),
  monthlyAmount: integer("monthly_amount").notNull(),
  startDate: date("start_date").notNull(),
  status: planStatusEnum("status").notNull().default("active"),
  guarantorName: text("guarantor_name"),
  guarantorCnic: text("guarantor_cnic"),
  guarantorPhone: text("guarantor_phone"),
  createdAt: created(),
}, (t) => [
  // The 30% rule is enforced by the database itself, not only by the website
  check("min_down_payment_30pct", sql`${t.downPayment} * 100 >= ${t.cashPrice} * 30`),
  check("months_allowed", sql`${t.months} in (3, 6, 9, 12, 18, 24)`),
]);

export const installmentSchedule = pgTable("installment_schedule", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").notNull().references(() => installmentPlans.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  dueDate: date("due_date").notNull(),
  amount: integer("amount").notNull(),
  paidAmount: integer("paid_amount").notNull().default(0),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}, (t) => [uniqueIndex("sched_plan_num").on(t.planId, t.number), index("sched_due_idx").on(t.dueDate)]);

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  saleId: integer("sale_id").references(() => sales.id),
  planId: integer("plan_id").references(() => installmentPlans.id),
  kind: varchar("kind", { length: 20 }).notNull(), // sale | down_payment | installment | refund
  amount: integer("amount").notNull(),
  method: payMethodEnum("method").notNull(),
  providerRef: text("provider_ref"),
  receivedBy: integer("received_by").references(() => users.id),
  createdAt: created(),
}, (t) => [index("payments_store_date_idx").on(t.storeId, t.createdAt)]);

export const followUps = pgTable("follow_ups", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id").notNull().references(() => installmentPlans.id, { onDelete: "cascade" }),
  kind: followUpEnum("kind").notNull(),
  note: text("note").notNull(),
  userId: integer("user_id").references(() => users.id),
  createdAt: created(),
});

export const returns = pgTable("returns", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull().references(() => sales.id),
  productId: integer("product_id").notNull().references(() => products.id),
  storeId: integer("store_id").notNull().references(() => stores.id),
  qty: integer("qty").notNull(),
  refundAmount: integer("refund_amount").notNull(),
  reason: text("reason").notNull(),
  restock: boolean("restock").notNull(),
  createdAt: created(),
});

// ---------- Expenses and monthly dues
export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  date: date("date").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  amount: integer("amount").notNull(),
  paidVia: payMethodEnum("paid_via").notNull().default("cash"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: created(),
}, (t) => [index("expenses_store_date_idx").on(t.storeId, t.date)]);

export const recurringDues = pgTable("recurring_dues", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  item: text("item").notNull(),
  category: dueCategoryEnum("category").notNull(),
  payee: text("payee").notNull().default(""),
  amount: integer("amount").notNull(),
  dueDay: integer("due_day").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const duePayments = pgTable("due_payments", {
  id: serial("id").primaryKey(),
  dueId: integer("due_id").notNull().references(() => recurringDues.id, { onDelete: "cascade" }),
  month: date("month").notNull(), // first day of the month
  amount: integer("amount").notNull(),
  paidAmount: integer("paid_amount").notNull().default(0),
  paidAt: date("paid_at"),
}, (t) => [uniqueIndex("due_month_uq").on(t.dueId, t.month)]);

// ---------- Cameras
export const cameras = pgTable("cameras", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  name: text("name").notNull(),
  /** Path of the stream on the relay server, e.g. "gulberg-counter1" */
  streamKey: text("stream_key").notNull().unique(),
  isOnline: boolean("is_online").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const cameraAccessLog = pgTable("camera_access_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  storeId: integer("store_id").notNull().references(() => stores.id),
  cameraId: integer("camera_id").references(() => cameras.id),
  createdAt: created(),
});

// ---------- System
export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: created(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

/** Raw bytes column (Postgres bytea). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * Product photos downloaded from the shops they came from and served by the store itself (/img), so they
 * show even when the original site blocks hotlinking or visitors from abroad. Keyed by the original URL.
 * A row without bytes records a failed download (retried after a day). Keys starting "page:" record that
 * no photo could be found on a product's shop page.
 */
export const media = pgTable("media", {
  url: text("url").primaryKey(),
  contentType: text("content_type"),
  bytes: bytea("bytes"),
  size: integer("size").notNull().default(0),
  status: integer("status").notNull().default(0),
  error: text("error"),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Site-survey and installation requests from the solar design site, with the design and quote the customer saw. */
export const solarRequests = pgTable("solar_requests", {
  id: serial("id").primaryKey(),
  createdAt: created(),
  name: text("name").notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  email: text("email"),
  city: text("city").notNull(),
  address: text("address").notNull().default(""),
  roofType: text("roof_type").notNull().default(""),
  preferredDate: date("preferred_date"),
  message: text("message").notNull().default(""),
  systemType: text("system_type").notNull().default(""),
  systemKw: text("system_kw").notNull().default(""),
  batteryKwh: text("battery_kwh").notNull().default(""),
  estimate: integer("estimate").notNull().default(0),
  design: text("design").notNull().default(""), // the encoded design, so the admin can reopen the exact quote
  status: text("status").notNull().default("new"), // new, contacted, surveyed, quoted, installed, cancelled
  notes: text("notes").notNull().default(""),
}, (t) => [index("solar_requests_created_idx").on(t.createdAt)]);
