import { NextResponse } from "next/server";
import { and, db, eq, inArray, products } from "@/lib/db";
import { readCart, writeCart } from "@/lib/cart";

/**
 * /cart/add?items=12:2,34:1 puts several products in the cart at once, then opens the cart.
 * The solar design site uses it for "Buy the equipment in our store".
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const wanted = new Map<number, number>();
  for (const part of (url.searchParams.get("items") ?? "").split(",").slice(0, 20)) {
    const [id, qty] = part.split(":").map((x) => Number.parseInt(x, 10));
    if (Number.isInteger(id) && id > 0) wanted.set(id, Math.min(50, Math.max(1, Number.isInteger(qty) ? qty : 1)));
  }
  if (wanted.size) {
    const found = await db.select({ id: products.id }).from(products).where(and(inArray(products.id, [...wanted.keys()]), eq(products.isActive, true)));
    const cart = await readCart();
    for (const { id } of found) {
      const line = cart.find((l) => l.productId === id);
      if (line) line.qty = Math.max(line.qty, wanted.get(id)!);
      else cart.push({ productId: id, qty: wanted.get(id)! });
    }
    await writeCart(cart.slice(0, 20));
  }
  return NextResponse.redirect(new URL("/cart", url), 303);
}
