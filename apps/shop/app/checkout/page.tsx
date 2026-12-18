import Link from "next/link";
import type { Metadata } from "next";
import { db, products, storeStock, inArray, q } from "@/lib/db";
import { minDownPayment } from "@store/core";
import { Empty } from "@store/ui";
import { readCart } from "@/lib/cart";
import { currentCustomer } from "@/lib/session";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };
type SP = Promise<{ buy?: string; mode?: string; down?: string; months?: string }>;

export default async function CheckoutPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const buy = Number(sp.buy) || null;
  const lines = buy ? [{ productId: buy, qty: 1 }] : await readCart();
  if (!lines.length) return <div className="mx-auto max-w-3xl px-4 py-10"><Empty>Nothing to check out. <Link href="/shop" className="font-semibold text-yellow-700">Browse products</Link></Empty></div>;
  const ids = lines.map((l) => l.productId);
  const [prods, stock, stores, me] = await Promise.all([
    db.select().from(products).where(inArray(products.id, ids)),
    db.select().from(storeStock).where(inArray(storeStock.productId, ids)),
    q.activeStores(), currentCustomer(),
  ]);
  const items = lines.map((l) => { const p = prods.find((x) => x.id === l.productId)!; return { id: p.id, sku: p.sku, name: p.name, image: p.image, price: p.salePrice, qty: l.qty, eligible: p.installmentEligible }; });
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const storeOptions = stores.map((s) => ({ id: s.id, name: s.name, city: s.city,
    ok: lines.every((l) => (stock.find((x) => x.storeId === s.id && x.productId === l.productId)?.qty ?? 0) >= l.qty) }));
  const eligible = items.every((i) => i.eligible);
  const mode = sp.mode === "installment" && eligible ? "installment" : "full";
  const down = Math.max(minDownPayment(total), Number(sp.down) || Math.ceil(total * 0.35 / 100) * 100);
  return (
    <div className="bg-gray-50"><div className="mx-auto max-w-6xl px-4 pb-16 pt-10 md:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-gray-900">Checkout</h1>
      <p className="text-gray-600">Secure checkout · official warranty · FBR-verified invoice</p>
      <CheckoutForm buy={buy} items={items} total={total} stores={storeOptions} eligible={eligible}
        initial={{ mode, down, months: [3, 6, 9, 12].includes(Number(sp.months)) ? Number(sp.months) : 12 }}
        me={me ? { name: me.name, phone: me.phone, city: me.city, address: me.address, cnic: me.cnic ?? "" } : null} />
    </div></div>
  );
}
