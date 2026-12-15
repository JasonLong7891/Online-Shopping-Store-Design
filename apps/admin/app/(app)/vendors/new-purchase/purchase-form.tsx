"use client";
import { useState, useTransition } from "react";
import { rs, today } from "@store/core";
import { savePurchase } from "./actions";

interface Prod { id: number; name: string; cost: number; warrantyMonths: number; warrantyDetails: string }
export function PurchaseForm({ vendors, stores, products, defaultStore, defaultVendor }: { vendors: { id: number; name: string; terms: string }[]; stores: { id: number; name: string }[]; products: Prod[]; defaultStore: number; defaultVendor: number }) {
  const year = new Date().getFullYear();
  const line = (p: Prod = products[0]) => ({ productId: p.id, qty: 1, unitCost: p.cost, yearOfManufacture: year, warrantyMonths: p.warrantyMonths, warrantyDetails: p.warrantyDetails });
  const [vendorId, setVendor] = useState(defaultVendor);
  const [storeId, setStore] = useState(defaultStore);
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState<"cash" | "credit">((vendors.find((v) => v.id === defaultVendor)?.terms as "cash" | "credit") ?? "cash");
  const [paid, setPaid] = useState(0);
  const [method, setMethod] = useState<"bank_transfer" | "cash">("bank_transfer");
  const [items, setItems] = useState([line()]);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const total = items.reduce((s, i) => s + i.qty * i.unitCost, 0);
  const upd = (k: number, patch: Partial<ReturnType<typeof line>>) => setItems((xs) => xs.map((x, j) => j === k ? { ...x, ...patch } : x));
  return (
    <div className="card space-y-5 p-5">
      <div className="grid gap-3 md:grid-cols-4">
        <label><span className="label">Vendor</span><select value={vendorId} onChange={(e) => { const v = vendors.find((x) => x.id === Number(e.target.value)); setVendor(Number(e.target.value)); if (v) setMode(v.terms as "cash" | "credit"); }} className="input">{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
        <label><span className="label">Receiving store</span><select value={storeId} onChange={(e) => setStore(Number(e.target.value))} className="input">{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label><span className="label">Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" /></label>
        <label><span className="label">Bought on</span><select value={mode} onChange={(e) => setMode(e.target.value as "cash" | "credit")} className="input"><option value="cash">Cash (paid in full)</option><option value="credit">Credit (pay later)</option></select></label>
      </div>
      <table className="w-full">
        <thead><tr><th className="th">Product</th><th className="th w-20">Qty</th><th className="th w-32">Unit cost</th><th className="th w-24">Year made</th><th className="th w-24">Warranty (mo)</th><th className="th">Warranty details</th><th className="th text-right">Line total</th><th className="th" /></tr></thead>
        <tbody>{items.map((it, k) => (
          <tr key={k}>
            <td className="td"><select value={it.productId} onChange={(e) => { const p = products.find((x) => x.id === Number(e.target.value))!; upd(k, line(p)); }} className="input py-1.5">{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></td>
            <td className="td"><input type="number" min={1} value={it.qty} onChange={(e) => upd(k, { qty: Number(e.target.value) })} className="input py-1.5" /></td>
            <td className="td"><input type="number" min={1} value={it.unitCost} onChange={(e) => upd(k, { unitCost: Number(e.target.value) })} className="input py-1.5" /></td>
            <td className="td"><input type="number" value={it.yearOfManufacture} onChange={(e) => upd(k, { yearOfManufacture: Number(e.target.value) })} className="input py-1.5" /></td>
            <td className="td"><input type="number" value={it.warrantyMonths} onChange={(e) => upd(k, { warrantyMonths: Number(e.target.value) })} className="input py-1.5" /></td>
            <td className="td"><input value={it.warrantyDetails} onChange={(e) => upd(k, { warrantyDetails: e.target.value })} className="input py-1.5" /></td>
            <td className="td text-right font-semibold num">{rs(it.qty * it.unitCost)}</td>
            <td className="td">{items.length > 1 && <button onClick={() => setItems((xs) => xs.filter((_, j) => j !== k))} className="text-red-600" aria-label="Remove">✕</button>}</td>
          </tr>))}</tbody>
      </table>
      <button onClick={() => setItems((xs) => [...xs, line()])} className="btn-ghost">+ Add item</button>
      <div className="flex flex-wrap items-end justify-end gap-4 border-t border-line pt-4">
        {mode === "credit" && <label><span className="label">Paid now</span><input type="number" min={0} max={total} value={paid} onChange={(e) => setPaid(Number(e.target.value))} className="input w-40" /></label>}
        <label><span className="label">Paid by</span><select value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="input w-40"><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option></select></label>
        <div className="text-right"><div className="text-xs text-mut">Total</div><b className="text-2xl num">{rs(total)}</b>{mode === "credit" && <div className="text-xs text-amber-700">Due later: {rs(total - paid)}</div>}</div>
        <button disabled={pending} onClick={() => start(async () => { const r = await savePurchase({ vendorId, storeId, date, mode, amountPaid: paid, method, items }); if (r?.error) setErr(r.error); })} className="btn-primary px-6 py-3">{pending ? "Saving…" : "Save and add to stock"}</button>
      </div>
      {err && <p className="text-sm font-semibold text-red-700">{err}</p>}
    </div>
  );
}
