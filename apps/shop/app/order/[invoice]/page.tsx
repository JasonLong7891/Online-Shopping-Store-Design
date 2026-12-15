import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db, sales, saleItems, products, stores, installmentPlans, payments, eq } from "@/lib/db";
import { rs } from "@store/core";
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
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-green-100 text-3xl">✓</div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Thank you, your order is confirmed</h1>
        <p className="text-mut">Invoice {row.sale.invoiceNumber} · {row.store.name}</p>
      </div>
      <div className="card mt-6 p-6">
        <ul className="space-y-2 text-sm">
          {items.map(({ i, p }) => <li key={i.id} className="flex justify-between"><span>{p.image} {p.name} × {i.qty}</span><b className="num">{rs(i.unitPrice * i.qty)}</b></li>)}
        </ul>
        <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><span className="text-mut">Total (incl. sales tax {rs(row.sale.taxIncluded)})</span><b className="num">{rs(row.sale.total)}</b></div>
          {pays.map((p) => <div key={p.id} className="flex justify-between"><span className="text-mut">Paid ({p.method}{p.kind === "down_payment" ? ", down payment" : ""})</span><span className="num">{rs(p.amount)}</span></div>)}
        </div>
        {plan && (
          <div className="mt-4 rounded-xl bg-orange-50 p-4 text-sm">
            <b>Installment plan {plan.planNumber}</b>
            <p className="text-mut">{rs(plan.monthlyAmount)} per month for {plan.months} months. Your first payment is due one month from today.</p>
            <Link href="/account" className="mt-2 inline-block font-semibold text-pay">See your schedule →</Link>
          </div>
        )}
        <div className="mt-5 flex items-center gap-4 rounded-xl border border-line p-4">
          {qr ? <img src={qr} alt="FBR invoice QR code" className="size-24" /> : <div className="grid size-24 place-items-center rounded bg-gray-100 text-xs text-mut">QR pending</div>}
          <div className="text-sm">
            <b>FBR invoice</b>
            <p className="font-mono">{fbr ?? "Being reported to FBR…"}</p>
            <p className="text-xs text-mut">Scan with the FBR Tax Asaan app to verify this invoice. POS ID {row.store.fbrPosId}.</p>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-center gap-3"><Link href="/shop" className="btn-ghost">Continue shopping</Link>{me && <Link href="/account" className="btn-dark">My account</Link>}</div>
    </div>
  );
}
