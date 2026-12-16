import "server-only";
import { cookies } from "next/headers";
import { readSession, signSession } from "@store/core/server";
import { db, customers, eq } from "@/lib/db";

const COOKIE = "ys_customer";
export async function currentCustomer() {
  const s = await readSession((await cookies()).get(COOKIE)?.value);
  if (!s || s.kind !== "customer") return null;
  const [c] = await db.select().from(customers).where(eq(customers.id, Number(s.sub)));
  return c ?? null;
}
export async function loginCustomer(id: number, name: string) {
  const token = await signSession({ sub: String(id), kind: "customer", name }, "30d");
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false", path: "/", maxAge: 60 * 60 * 24 * 30 });
}
export async function logoutCustomer() { (await cookies()).delete(COOKIE); }
