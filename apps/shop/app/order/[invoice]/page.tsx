import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db, sales, saleItems, products, stores, installmentPlans, payments, eq } from "@/lib/db";
import { ArrowRight, BadgeCheck, CalendarCheck, Check, QrCode, ShoppingBag, User } from "lucide-react";
import { rs } from "@store/core";
import { ProductImage } from "@store/ui";
import { currentCustomer } from "@/lib/session";

export const metadata = { title: "Order receipt" };

export default async function OrderPage({ params }: { params: Promise<{ invoice: string }> }) {
  const { invoice } = await params;
  const [row] = await db.select({ sale: sales, store: stores }).from(sales).innerJoin(stores, eq(stores.id, sales.storeId)).where(eq(sales.invoiceNumber, invoice));
  if (!row) notFound();
  // Only the buyer can see a receipt: signed-in owner of the order, or the browser that just placed it
  const me = await currentCustomer();
  const last = (await cookies()).get("ys_last_order")?.value;
  if (row.sale.customerId !== me?.id && last !== invoice) notFound();
  const [items, [plan], pays] = await Promise.all([
    db.select({ i: saleItems, p: products }).from(saleItems).innerJoin(products, eq(products.id, saleItems.productId)).where(eq(saleItems.saleId, row.sale.id)),
    db.select().from(installmentPlans).where(eq(installmentPlans.saleId, row.sale.id)),
    db.select().from(payments).where(eq(payments.saleId, row.sale.id)),
  ]);
  const fbr = row.sale.fbrInvoiceNumber;
  const qr = fbr ? await QRCode.toDataURL(fbr, { margin: 1, width: 160 }) : null;
  return (
    <div className="bg-gray-50"><div className="mx-auto max-w-2xl px-4 pb-16 pt-12">
      <div className="text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 text-white shadow-lg"><Check className="size-8" strokeWidth={3} /></div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900">Thank you, your order is confirmed</h1>
        <p className="mt-1 text-gray-600">Invoice <span className="font-mono font-semibold text-gray-900">{row.sale.invoiceNumber}</span> · {row.store.name}</p>
      </div>
      <div className="card mt-8 overflow-hidden">
        <div className="flex items-center gap-2 border-b bg-yellow-50 p-4"><ShoppingBag className="size-5 text-yellow-600" /><h2 className="text-lg font-semibold">Your items</h2></div>
        <div className="p-6">
        <ul className="divide-y divide-gray-100 text-sm">
          {items.map(({ i, p }) => (
            <li key={i.id} className="flex items-center gap-3 py-3 first:pt-0">
              <ProductImage sku={p.sku} image={p.image} name={p.name} className="size-14 shrink-0" imgClassName="p-1" fallbackSize="text-2xl" />
              <span className="flex-1 font-medium">{p.name} <span className="text-gray-500">× {i.qty}</span></span><b className="num">{rs(i.unitPrice * i.qty)}</b>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><span className="text-mut">Total (incl. sales tax {rs(row.sale.taxIncluded)})</span><b className="num">{rs(row.sale.total)}</b></div>
          {pays.map((p) => <div key={p.id} className="flex justify-between"><span className="text-mut">Paid ({p.method}{p.kind === "down_payment" ? ", down payment" : ""})</span><span className="num">{rs(p.amount)}</span></div>)}
        </div>
        {plan && (
          <div className="mt-4 rounded-xl border border-orange-100 bg-orange-50/70 p-4 text-sm">
            <b className="inline-flex items-center gap-1.5"><CalendarCheck className="size-4 text-orange-600" />Installment plan {plan.planNumber}</b>
            <p className="text-mut">{rs(plan.monthlyAmount)} per month for {plan.months} months. Your first payment is due one month from today.</p>
            <Link href="/account" className="mt-2 inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700">See your schedule<ArrowRight className="size-4" /></Link>
          </div>
        )}
        <div className="mt-5 flex items-center gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
          {qr ? <img src={qr} alt="FBR invoice QR code" className="size-24" /> : <div className="grid size-24 place-items-center rounded-lg bg-white text-gray-300"><QrCode className="size-10" /></div>}
          <div className="text-sm">
            <b className="inline-flex items-center gap-1.5"><BadgeCheck className="size-4 text-green-600" />FBR invoice</b>
            <p className="font-mono">{fbr ?? "Being reported to FBR…"}</p>
            <p className="text-xs text-mut">Scan with the FBR Tax Asaan app to verify this invoice. POS ID {row.store.fbrPosId}.</p>
          </div>
        </div>
        </div>
      </div>
      <div className="mt-8 flex justify-center gap-3"><Link href="/shop" className="btn-ghost px-5">Continue shopping</Link>{me && <Link href="/account" className="btn-primary px-5"><User className="size-4" />My account</Link>}</div>
    </div></div>
  );
}
