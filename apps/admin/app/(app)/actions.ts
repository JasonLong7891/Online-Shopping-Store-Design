"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentStaff, setStoreCookie, endStaffSession } from "@/lib/session";

export async function switchStore(v: string) {
  const u = await currentStaff();
  if (!u) redirect("/login");
  if (v === "all" ? u.role === "cashier" : !u.stores.some((s) => String(s.id) === v)) return;
  await setStoreCookie(v);
  revalidatePath("/", "layout");
}
export async function logout() { await endStaffSession(); redirect("/login"); }
