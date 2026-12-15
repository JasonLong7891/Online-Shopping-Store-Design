import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db, sales, saleItems, products, stores, customers, installmentPlans, payments, users, eq } from "@/lib/db";
import { rs } from "@store/core";
import { getScope } from "@/lib/session";
import { PrintButton } from "./print";

export const metadata = { title: "Receipt" };

export default async function Receipt({ params }: { params: Promise<{ invoice: string }> }) {
  const { invoice } = await params;
  const { user } = await getScope();
  const [row] = await db.select({ sale: sales, store: stores, customer: customers, cashier: users.name }).from(sales)
    .innerJoin(stores, eq(stores.id, sales.storeId)).leftJoin(customers, eq(customers.id, sales.customerId)).leftJoin(users, eq(users.id, sales.createdBy))
    .where(eq(sales.invoiceNumber, invoice));
  if (!row || !user.stores.some((s) => s.id === row.sale.storeId)) notFound();
  const [items, [plan], pays] = await Promise.all([
    db.select({ i: saleItems, p: products }).from(saleItems).innerJoin(products, eq(products.id, saleItems.productId)).where(eq(saleItems.saleId, row.sale.id)),
    db.select().from(installmentPlans).where(eq(installmentPlans.saleId, row.sale.id)),
    db.select().from(payments).where(eq(payments.saleId, row.sale.id)),
  ]);
  const qr = row.sale.fbrInvoiceNumber ? await QRCode.toDataURL(row.sale.fbrInvoiceNumber, { margin: 0, width: 120 }) : null;
  return (
    <div className="mx-auto my-6 w-[80mm] bg-white p-4 font-mono text-[11px] leading-snug text-black shadow print:my-0 print:shadow-none">
      <div className="text-center"><b className="text-sm">YourStore · {row.store.name}</b><div>{row.store.address}</div><div>{row.store.phone}</div><div>FBR POS ID {row.store.fbrPosId}</div></div>
      <div className="my-2 border-t border-dashed border-black" />
      <div>Invoice: {row.sale.invoiceNumber}</div>
      <div>Date: {row.sale.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Karachi" })}</div>
      <div>Cashier: {row.cashier ?? "Online"}</div>
      {row.customer && <div>Customer: {row.customer.name} {row.customer.phone}</div>}
      <div className="my-2 border-t border-dashed border-black" />
      {items.map(({ i, p }) => (
        <div key={i.id} className="mb-1"><div>{p.name}</div><div className="flex justify-between"><span>{i.qty} × {rs(i.unitPrice)}</span><span>{rs(i.qty * i.unitPrice)}</span></div>
          {i.serialNumber && <div>S/N {i.serialNumber} · warranty {p.warrantyMonths} months</div>}</div>
      ))}
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex justify-between"><span>Subtotal</span><span>{rs(row.sale.subtotal)}</span></div>
      {row.sale.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{rs(row.sale.discount)}</span></div>}
      <div className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{rs(row.sale.total)}</span></div>
      <div className="flex justify-between"><span>Sales tax included (18%)</span><span>{rs(row.sale.taxIncluded)}</span></div>
      {pays.map((p) => <div key={p.id} className="flex justify-between"><span>Paid {p.method}{p.kind === "down_payment" ? " (down payment)" : ""}</span><span>{rs(p.amount)}</span></div>)}
      {plan && <><div className="my-2 border-t border-dashed border-black" /><div>Installment plan {plan.planNumber}</div><div>{plan.months} × {rs(plan.monthlyAmount)} per month</div><div>Total payable {rs(plan.downPayment + plan.financedTotal)}</div><div>Guarantor: {plan.guarantorName}</div></>}
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex items-center gap-3">
        {qr ? <img src={qr} alt="FBR QR" className="size-[25mm]" /> : null}
        <div><b>FBR Invoice #</b><div className="break-all">{row.sale.fbrInvoiceNumber ?? "Pending sync"}</div><div>Verify with the Tax Asaan app</div></div>
      </div>
      <div className="mt-3 text-center">Thank you for shopping with us!</div>
      <PrintButton />
    </div>
  );
}
