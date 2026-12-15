"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { q, db, customers, products, eq, inArray } from "@/lib/db";
import { isCnic, fmtCnic, normPhone, quotePlan, PlanError } from "@store/core";
import { hashPassword, startOnlinePayment, type PayMethod } from "@store/core/server";
import { readCart, writeCart } from "@/lib/cart";
import { currentCustomer, loginCustomer } from "@/lib/session";

export interface CheckoutState { error?: string; field?: string }
const ONLINE_METHODS: PayMethod[] = ["card", "jazzcash", "easypaisa", "raast"];
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function placeOrder(_: CheckoutState, f: FormData): Promise<CheckoutState> {
  const buy = Number(str(f, "buy")) || null;
  const lines = buy ? [{ productId: buy, qty: 1 }] : await readCart();
  if (!lines.length) return { error: "Your cart is empty." };
  const mode = str(f, "mode") === "installment" ? "installment" : "full";
  const method = str(f, "method") as PayMethod;
  if (!ONLINE_METHODS.includes(method)) return { error: "Choose how you want to pay.", field: "method" };
  const storeId = Number(str(f, "storeId"));
  if (!storeId) return { error: "Choose a store for pickup or delivery.", field: "storeId" };
  const name = str(f, "name"), phone = normPhone(str(f, "phone")), city = str(f, "city"), address = str(f, "address");
  if (name.length < 3) return { error: "Enter your full name.", field: "name" };
  if (!/^03\d{9}$/.test(phone)) return { error: "Enter a mobile number like 03001234567.", field: "phone" };
  const cnic = str(f, "cnic"), password = str(f, "password");
  if (password && password.length < 8) return { error: "The password must be at least 8 characters.", field: "password" };

  let installment = null as null | { downPayment: number; months: number; guarantorName: string; guarantorCnic: string; guarantorPhone: string };
  const prods = await db.select().from(products).where(inArray(products.id, lines.map((l) => l.productId)));
  const total = lines.reduce((s, l) => s + (prods.find((p) => p.id === l.productId)?.salePrice ?? 0) * l.qty, 0);
  if (mode === "installment") {
    if (!isCnic(cnic)) return { error: "Installments need your CNIC (13 digits).", field: "cnic" };
    const g = { guarantorName: str(f, "gName"), guarantorCnic: str(f, "gCnic"), guarantorPhone: normPhone(str(f, "gPhone")) };
    if (g.guarantorName.length < 3 || !isCnic(g.guarantorCnic) || !/^03\d{9}$/.test(g.guarantorPhone)) return { error: "Enter the guarantor's name, CNIC and mobile number.", field: "gName" };
    if (fmtCnic(g.guarantorCnic) === fmtCnic(cnic)) return { error: "The guarantor must be a different person.", field: "gCnic" };
    try { quotePlan({ cashPrice: total, downPayment: Number(str(f, "down")), months: Number(str(f, "months")) }); }
    catch (e) { return { error: e instanceof PlanError ? e.message : "Check the plan details.", field: "down" }; }
    installment = { downPayment: Number(str(f, "down")), months: Number(str(f, "months")), ...g, guarantorCnic: fmtCnic(g.guarantorCnic) };
  }

  // Find or create the customer by phone. An existing account with a password must sign in first.
  const me = await currentCustomer();
  let [cust] = await db.select().from(customers).where(eq(customers.phone, phone));
  let isNew = false;
  if (cust && cust.passwordHash && me?.id !== cust.id) return { error: "This number already has an account. Please sign in first.", field: "phone" };
  if (!cust) {
    [cust] = await db.insert(customers).values({ name, phone, city, address, cnic: cnic ? fmtCnic(cnic) : null, passwordHash: password ? await hashPassword(password) : null }).returning();
    isNew = true;
  } else {
    await db.update(customers).set({ name, city, address, ...(cnic ? { cnic: fmtCnic(cnic) } : {}), ...(password && !cust.passwordHash ? { passwordHash: await hashPassword(password) } : {}) }).where(eq(customers.id, cust.id));
  }

  const payNow = installment ? installment.downPayment : total;
  const pay = await startOnlinePayment({ orderRef: `WEB-${Date.now()}`, amount: payNow, method, customerPhone: phone, description: `YourStore order (${lines.length} items)`, returnUrl: `${process.env.SHOP_URL ?? ""}/checkout/return` });
  if (pay.kind === "error") return { error: `Payment could not start: ${pay.message}` };
  if (pay.kind === "redirect") redirect(pay.url);

  let invoice: string;
  try {
    const { sale } = await q.createSale({ storeId, channel: "online", customerId: cust.id, lines, method, providerRef: pay.providerRef, installment });
    invoice = sale.invoiceNumber;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "The order could not be placed." };
  }
  if (!buy) await writeCart([]);
  if (isNew || me?.id === cust.id || password) await loginCustomer(cust.id, cust.name);
  (await cookies()).set("ys_last_order", invoice, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 });
  redirect(`/order/${invoice}`);
}
