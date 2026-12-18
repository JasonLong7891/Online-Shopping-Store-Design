import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CalendarCheck, CreditCard, Minus, Plus, ShieldCheck, ShoppingCart } from "lucide-react";
import { db, products, inArray } from "@/lib/db";
import { rs, fromPerMonth } from "@store/core";
import { ProductImage } from "@store/ui";
import { readCart } from "@/lib/cart";
import { setQty } from "./actions";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  const cart = await readCart();
  const rows = cart.length ? await db.select().from(products).where(inArray(products.id, cart.map((l) => l.productId))) : [];
  const lines = cart.map((l) => ({ ...l, p: rows.find((r) => r.id === l.productId)! })).filter((l) => l.p);
  const total = lines.reduce((s, l) => s + l.p.salePrice * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const allEligible = lines.every((l) => l.p.installmentEligible);
  return (
    <div className="min-h-[60vh] bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 md:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Your cart</h1>
        <p className="text-gray-600">{count ? `${count} item${count > 1 ? "s" : ""} ready for checkout` : "Nothing here yet"}</p>
        {!lines.length ? (
          <div className="card mt-8 flex flex-col items-center gap-4 p-12 text-center">
            <span className="icon-chip size-16"><ShoppingCart className="size-8" /></span>
            <div><b className="text-lg">Your cart is empty</b><p className="text-sm text-gray-500">Find a TV, phone or appliance and take it home on easy installments.</p></div>
            <Link href="/shop" className="btn-primary px-6 py-3">Start shopping<ArrowRight className="size-4" /></Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="card divide-y divide-gray-100">
              {lines.map((l) => (
                <div key={l.productId} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
                  <Link href={`/p/${l.p.slug}`}><ProductImage sku={l.p.sku} image={l.p.image} name={l.p.name} className="size-24 shrink-0" imgClassName="p-2" fallbackSize="text-4xl" /></Link>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{l.p.brand}</div>
                    <Link href={`/p/${l.p.slug}`} className="font-semibold text-gray-900 hover:text-yellow-700">{l.p.name}</Link>
                    <div className="text-sm text-gray-500 num">{rs(l.p.salePrice)} each</div>
                    {l.p.installmentEligible && <div className="mt-1 text-xs font-medium text-orange-600">From {rs(fromPerMonth(l.p.salePrice))}/mo on installments</div>}
                  </div>
                  <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1">
                    <form action={setQty.bind(null, l.productId, l.qty - 1)}><button className="grid size-8 place-items-center rounded-lg text-gray-600 transition hover:bg-yellow-50 hover:text-yellow-700" aria-label="Less"><Minus className="size-4" /></button></form>
                    <b className="w-7 text-center num">{l.qty}</b>
                    <form action={setQty.bind(null, l.productId, Math.min(5, l.qty + 1))}><button className="grid size-8 place-items-center rounded-lg text-gray-600 transition hover:bg-yellow-50 hover:text-yellow-700" aria-label="More"><Plus className="size-4" /></button></form>
                  </div>
                  <b className="w-28 text-right text-lg num">{rs(l.p.salePrice * l.qty)}</b>
                </div>
              ))}
            </div>
            <div className="card h-fit overflow-hidden lg:sticky lg:top-44">
              <div className="flex items-center gap-2 border-b bg-yellow-50 p-4"><ShoppingCart className="size-5 text-yellow-600" /><h2 className="text-lg font-semibold">Order summary</h2></div>
              <div className="space-y-4 p-5">
                <div className="flex items-baseline justify-between"><span className="text-gray-500">Total (tax incl.)</span><b className="text-2xl num">{rs(total)}</b></div>
                {allEligible && <p className="rounded-xl border border-orange-100 bg-orange-50 p-3 text-sm text-gray-700">Or about <b className="text-orange-600">{rs(fromPerMonth(total))}/mo</b> for 12 months after 30% down.</p>}
                <Link href="/checkout?mode=full" className="btn-primary w-full py-3"><CreditCard className="size-4" />Checkout, pay in full</Link>
                {allEligible && <Link href="/checkout?mode=installment" className="btn-pay w-full py-3"><CalendarCheck className="size-4" />Checkout on installments</Link>}
                <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500"><ShieldCheck className="size-3.5" />Official warranty · FBR-verified invoice</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
