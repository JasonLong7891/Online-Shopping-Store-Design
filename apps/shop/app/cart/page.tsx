import Link from "next/link";
import type { Metadata } from "next";
import { db, products, inArray } from "@/lib/db";
import { rs, fromPerMonth } from "@store/core";
import { ProductArt, Empty } from "@store/ui";
import { readCart } from "@/lib/cart";
import { setQty } from "./actions";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  const cart = await readCart();
  const rows = cart.length ? await db.select().from(products).where(inArray(products.id, cart.map((l) => l.productId))) : [];
  const lines = cart.map((l) => ({ ...l, p: rows.find((r) => r.id === l.productId)! })).filter((l) => l.p);
  const total = lines.reduce((s, l) => s + l.p.salePrice * l.qty, 0);
  const allEligible = lines.every((l) => l.p.installmentEligible);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-extrabold tracking-tight">Your cart</h1>
      {!lines.length ? <div className="mt-6"><Empty>Your cart is empty. <Link href="/shop" className="font-semibold text-brand">Start shopping</Link></Empty></div> : (
        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
          <div className="card divide-y divide-gray-100">
            {lines.map((l, i) => (
              <div key={l.productId} className="flex items-center gap-4 p-4">
                <ProductArt emoji={l.p.image} seed={i} className="size-20 shrink-0" size="text-4xl" />
                <div className="flex-1">
                  <Link href={`/p/${l.p.slug}`} className="font-semibold hover:text-brand">{l.p.name}</Link>
                  <div className="text-sm text-mut num">{rs(l.p.salePrice)} each</div>
                </div>
                <div className="flex items-center gap-2">
                  <form action={setQty.bind(null, l.productId, l.qty - 1)}><button className="btn-ghost size-8 p-0" aria-label="Less">−</button></form>
                  <b className="w-6 text-center num">{l.qty}</b>
                  <form action={setQty.bind(null, l.productId, Math.min(5, l.qty + 1))}><button className="btn-ghost size-8 p-0" aria-label="More">+</button></form>
                </div>
                <b className="w-28 text-right num">{rs(l.p.salePrice * l.qty)}</b>
              </div>
            ))}
          </div>
          <div className="card h-fit space-y-3 p-5">
            <div className="flex justify-between"><span className="text-mut">Total</span><b className="text-xl num">{rs(total)}</b></div>
            {allEligible && <p className="rounded-lg bg-orange-50 p-3 text-sm">Or about <b className="text-pay">{rs(fromPerMonth(total))}/mo</b> for 12 months after 30% down.</p>}
            <Link href="/checkout?mode=full" className="btn-primary w-full">Checkout, pay in full</Link>
            {allEligible && <Link href="/checkout?mode=installment" className="btn-pay w-full">Checkout on installments</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
