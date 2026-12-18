"use server";
import { q, db, customers, installmentPlans, products, ilike, or, eq, and, sql, inArray } from "@/lib/db";
import { fmtCnic, isCnic, normPhone } from "@store/core";
import type { PayMethod } from "@store/core/server";
import { getScope, audit } from "@/lib/session";

export async function findCustomers(term: string) {
  await getScope();
  const t = term.trim();
  if (t.length < 3) return [];
  const rows = await db.select({ id: customers.id, name: customers.name, phone: customers.phone, cnic: customers.cnic,
    activePlans: sql<number>`(select count(*) from installment_plans p where p.customer_id = customers.id and p.status = 'active')`.mapWith(Number),
    overdue: sql<number>`(select count(*) from installment_schedule s join installment_plans p on p.id = s.plan_id where p.customer_id = customers.id and s.due_date < current_date and s.paid_amount < s.amount)`.mapWith(Number),
  }).from(customers).where(or(ilike(customers.name, `%${t}%`), ilike(customers.cnic, `%${t}%`), ...(/\d{3}/.test(t) ? [ilike(customers.phone, `%${normPhone(t)}%`)] : []))).limit(8);
  return rows;
}

export async function createCustomer(input: { name: string; phone: string; cnic?: string; city?: string }) {
  await getScope();
  const phone = normPhone(input.phone);
  if (input.name.trim().length < 3) return { error: "Enter the customer's name" };
  if (!/^03\d{9}$/.test(phone)) return { error: "Mobile number should look like 03001234567" };
  if (input.cnic && !isCnic(input.cnic)) return { error: "CNIC should be 13 digits" };
  const [existing] = await db.select().from(customers).where(eq(customers.phone, phone));
  if (existing) return { customer: { id: existing.id, name: existing.name, phone: existing.phone, cnic: existing.cnic, activePlans: 0, overdue: 0 } };
  const [c] = await db.insert(customers).values({ name: input.name.trim(), phone, cnic: input.cnic ? fmtCnic(input.cnic) : null, city: input.city ?? "Lahore" }).returning();
  return { customer: { id: c.id, name: c.name, phone: c.phone, cnic: c.cnic, activePlans: 0, overdue: 0 } };
}

export interface PosSale {
  storeId: number; customerId: number | null; discount: number; method: PayMethod;
  lines: { productId: number; qty: number; serialNumber?: string }[];
  installment: null | { downPayment: number; months: number; guarantorName: string; guarantorCnic: string; guarantorPhone: string };
}

export async function completeSale(s: PosSale): Promise<{ invoice?: string; error?: string }> {
  const { user, storeIds } = await getScope();
  if (!storeIds.includes(s.storeId) || !user.stores.some((st) => st.id === s.storeId)) return { error: "You cannot sell from this store" };
  if (!["cash", "card", "jazzcash", "easypaisa", "raast", "bank_transfer"].includes(s.method)) return { error: "Choose a payment method" };
  if (s.installment) {
    if (!s.customerId) return { error: "Pick or add the customer first. Installments need a CNIC." };
    const [c] = await db.select().from(customers).where(eq(customers.id, s.customerId));
    if (!c?.cnic) return { error: "This customer has no CNIC on file. Add it before an installment sale." };
    if (s.installment.guarantorName.trim().length < 3 || !isCnic(s.installment.guarantorCnic)) return { error: "Enter the guarantor's name and CNIC" };
    s.installment.guarantorCnic = fmtCnic(s.installment.guarantorCnic);
    s.installment.guarantorPhone = normPhone(s.installment.guarantorPhone);
  }
  // Cashiers can give at most 5% discount; managers and owners decide larger ones
  if (user.role === "cashier" && s.discount > 0) {
    const sub = await db.select({ id: products.id, salePrice: products.salePrice }).from(products).where(inArray(products.id, s.lines.map((l) => l.productId)));
    const total = s.lines.reduce((a, l) => a + (sub.find((p) => p.id === l.productId)?.salePrice ?? 0) * l.qty, 0);
    if (s.discount > total * 0.05) return { error: "Cashiers can give up to 5% discount. Ask a manager for more." };
  }
  try {
    const { sale, plan } = await q.createSale({ storeId: s.storeId, channel: "pos", customerId: s.customerId, lines: s.lines, discount: s.discount, method: s.method, userId: user.id, installment: s.installment });
    await audit(user.id, "sale", "sale", sale.invoiceNumber, { total: sale.total, mode: sale.mode, plan: plan?.planNumber, discount: s.discount });
    return { invoice: sale.invoiceNumber };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Sale failed" };
  }
}
