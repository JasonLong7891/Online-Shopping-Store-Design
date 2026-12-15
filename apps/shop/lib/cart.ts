import "server-only";
import { cookies } from "next/headers";
export interface CartLine { productId: number; qty: number }
const COOKIE = "ys_cart";
export async function readCart(): Promise<CartLine[]> {
  try {
    const raw = (await cookies()).get(COOKIE)?.value;
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((l) => Number.isInteger(l.productId) && l.qty > 0).slice(0, 20) : [];
  } catch { return []; }
}
export async function writeCart(lines: CartLine[]) {
  (await cookies()).set(COOKIE, JSON.stringify(lines), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 14 });
}
