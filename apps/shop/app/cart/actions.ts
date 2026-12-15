"use server";
import { revalidatePath } from "next/cache";
import { readCart, writeCart } from "@/lib/cart";

export async function addToCart(productId: number, qty = 1) {
  const cart = await readCart();
  const line = cart.find((l) => l.productId === productId);
  if (line) line.qty = Math.min(line.qty + qty, 5); else cart.push({ productId, qty });
  await writeCart(cart);
  revalidatePath("/", "layout");
}
export async function setQty(productId: number, qty: number) {
  const cart = (await readCart()).map((l) => (l.productId === productId ? { ...l, qty } : l)).filter((l) => l.qty > 0);
  await writeCart(cart);
  revalidatePath("/", "layout");
}
