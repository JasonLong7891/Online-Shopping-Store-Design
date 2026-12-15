"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, db, customers, installmentPlans, eq } from "@/lib/db";
import { normPhone } from "@store/core";
import { verifyPassword, startOnlinePayment, type PayMethod } from "@store/core/server";
import { currentCustomer, loginCustomer, logoutCustomer } from "@/lib/session";

export interface FormState { error?: string; ok?: string }
export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const phone = normPhone(String(f.get("phone") ?? ""));
  const [c] = await db.select().from(customers).where(eq(customers.phone, phone));
  // Same message either way, so the form does not reveal which numbers have accounts
  if (!c || !(await verifyPassword(String(f.get("password") ?? ""), c.passwordHash))) return { error: "Wrong mobile number or password." };
  await loginCustomer(c.id, c.name);
  redirect("/account");
}
export async function signOut() { await logoutCustomer(); redirect("/"); }

export async function payInstallment(_: FormState, f: FormData): Promise<FormState> {
  const me = await currentCustomer();
  if (!me) redirect("/account/login");
  const planId = Number(f.get("planId")), amount = Number(f.get("amount")), method = String(f.get("method")) as PayMethod;
  const [plan] = await db.select().from(installmentPlans).where(eq(installmentPlans.id, planId));
  if (!plan || plan.customerId !== me.id) return { error: "Plan not found." };
  if (!["card", "jazzcash", "easypaisa", "raast"].includes(method)) return { error: "Choose a payment method." };
  const pay = await startOnlinePayment({ orderRef: `${plan.planNumber}-${Date.now()}`, amount, method, customerPhone: me.phone, description: `Installment ${plan.planNumber}`, returnUrl: `${process.env.SHOP_URL ?? ""}/account` });
  if (pay.kind === "error") return { error: pay.message };
  if (pay.kind === "redirect") redirect(pay.url);
  try {
    const r = await q.recordInstallmentPayment(planId, amount, method, null, pay.providerRef);
    revalidatePath("/account");
    return { ok: r.remaining === 0 ? "Paid. Your plan is complete!" : "Payment received. Thank you!" };
  } catch (e) { return { error: e instanceof Error ? e.message : "Payment failed." }; }
}
