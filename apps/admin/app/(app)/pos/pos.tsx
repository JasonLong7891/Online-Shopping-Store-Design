"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { rs, quotePlan, minDownPayment, PLAN_MONTHS, taxIncluded, addMonths, toISO } from "@store/core";
import { ProductImage, cx } from "@store/ui";
import { findCustomers, createCustomer, completeSale } from "./actions";

interface P { id: number; name: string; sku: string; price: number; image: string; stock: number; cat: string; eligible: boolean; warrantyMonths: number }
interface Cust { id: number; name: string; phone: string; cnic: string | null; activePlans: number; overdue: number }
type Method = "cash" | "card" | "jazzcash" | "easypaisa" | "raast" | "installment";
const METHODS: { id: Method; label: string; icon: string }[] = [
  { id: "cash", label: "Cash", icon: "💵" }, { id: "card", label: "Card", icon: "💳" }, { id: "jazzcash", label: "JazzCash", icon: "🟥" },
  { id: "easypaisa", label: "Easypaisa", icon: "🟩" }, { id: "raast", label: "Raast QR", icon: "🏦" }, { id: "installment", label: "Installment plan", icon: "◷" },
];

export function Pos({ storeId, role, products, cats }: { storeId: number; role: string; products: P[]; cats: { slug: string; name: string }[] }) {
  const [term, setTerm] = useState("");
  const [cat, setCat] = useState("");
  const [cart, setCart] = useState<{ id: number; qty: number; serial: string }[]>([]);
  const [stockLeft, setStockLeft] = useState(() => new Map(products.map((p) => [p.id, p.stock])));
  const [cust, setCust] = useState<Cust | null>(null);
  const [method, setMethod] = useState<Method>("cash");
  const [downMethod, setDownMethod] = useState<Exclude<Method, "installment">>("cash");
  const [discount, setDiscount] = useState(0);
  const [down, setDown] = useState(0);
  const [months, setMonths] = useState(12);
  const [g, setG] = useState({ name: "", cnic: "", phone: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  // Every word must match, so "ryzen 7600" finds "AMD Ryzen 5 7600 Processor". Only the first cards are drawn; search narrows it.
  const words = term.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = products.filter((p) => (!cat || p.cat === cat) && words.every((w) => `${p.name} ${p.sku}`.toLowerCase().includes(w)));
  const SHOW = 120;
  const shown = matches.slice(0, SHOW);
  const subtotal = cart.reduce((s, l) => s + byId.get(l.id)!.price * l.qty, 0);
  const total = Math.max(0, subtotal - discount);
  const isPlan = method === "installment";
  const minDown = total ? minDownPayment(total) : 0;
  const quote = isPlan && total > 0 ? quotePlan({ cashPrice: total, downPayment: Math.min(Math.max(down, minDown), total - 1), months }) : null;
  const planOk = cart.every((l) => byId.get(l.id)!.eligible);

  function add(id: number) {
    const left = stockLeft.get(id) ?? 0;
    const inCart = cart.find((l) => l.id === id)?.qty ?? 0;
    if (inCart >= left) { setError(`Only ${left} in stock at this store`); return; }
    setError("");
    setCart((c) => c.some((l) => l.id === id) ? c.map((l) => l.id === id ? { ...l, qty: l.qty + 1 } : l) : [...c, { id, qty: 1, serial: "" }]);
  }
  function qty(id: number, d: number) { setCart((c) => c.map((l) => l.id === id ? { ...l, qty: Math.min(l.qty + d, stockLeft.get(id) ?? 0) } : l).filter((l) => l.qty > 0)); }
  function scan(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    const hit = products.find((p) => p.sku.toLowerCase() === term.trim().toLowerCase()) ?? (shown.length === 1 ? shown[0] : null);
    if (hit) { add(hit.id); setTerm(""); }
  }
  function submit() {
    setError("");
    start(async () => {
      const r = await completeSale({
        storeId, customerId: cust?.id ?? null, discount, method: isPlan ? downMethod : method,
        lines: cart.map((l) => ({ productId: l.id, qty: l.qty, serialNumber: l.serial || undefined })),
        installment: isPlan && quote ? { downPayment: quote.downPayment, months, guarantorName: g.name, guarantorCnic: g.cnic, guarantorPhone: g.phone } : null,
      });
      if (r.error) { setError(r.error); return; }
      setStockLeft((m) => { const n = new Map(m); for (const l of cart) n.set(l.id, (n.get(l.id) ?? 0) - l.qty); return n; });
      setDone(r.invoice!); setCart([]); setCust(null); setDiscount(0); setMethod("cash"); setG({ name: "", cnic: "", phone: "" });
    });
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_440px]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={searchRef} value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={scan} autoFocus placeholder="Scan barcode or search product…" className="input mb-1 w-full" />
          {[{ slug: "", name: "All" }, ...cats].map((c) => (
            <button key={c.slug} onClick={() => setCat(c.slug)} className={cx("rounded-full px-3.5 py-1.5 text-sm font-semibold", cat === c.slug ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200" : "bg-white text-ink-2 ring-1 ring-gray-100 hover:bg-yellow-50 hover:text-yellow-700")}>{c.name}</button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
          {shown.map((p) => {
            const left = (stockLeft.get(p.id) ?? 0) - (cart.find((l) => l.id === p.id)?.qty ?? 0);
            const inCart = cart.some((l) => l.id === p.id);
            return (
              <button key={p.id} onClick={() => add(p.id)} disabled={left <= 0} className={cx("card lift p-2.5 text-left disabled:opacity-50", inCart && "ring-2 ring-yellow-500")}>
                <ProductImage sku={p.sku} image={p.image} name={p.name} className="h-28 w-full" imgClassName="p-2" fallbackSize="text-5xl" />
                <b className="mt-2 block truncate text-sm">{p.name}</b>
                <div className="flex items-center justify-between text-sm"><b className="num">{rs(p.price)}</b>
                  {left <= 0 ? <span className="pill-bad">Out</span> : left <= 2 ? <span className="pill-bad">{left} left</span> : <span className="text-xs text-mut">{left} in stock</span>}</div>
              </button>
            );
          })}
        </div>
        {matches.length > SHOW && <p className="mt-3 text-center text-sm text-mut">Showing {SHOW} of {matches.length.toLocaleString("en-PK")} products. Type a name, brand or SKU to find the rest.</p>}
        {!matches.length && <p className="mt-6 text-center text-sm text-mut">No product matches “{term}”.</p>}
      </div>

      <div className="card h-fit p-5 xl:sticky xl:top-5">
        <div className="flex items-center justify-between"><b className="text-lg">Current sale</b><span className="pill-neutral">{cart.reduce((s, l) => s + l.qty, 0)} items</span></div>
        <CustomerPicker cust={cust} setCust={setCust} />
        <ul className="mt-3 divide-y divide-gray-100">
          <AnimatePresence initial={false}>
            {cart.map((l) => { const p = byId.get(l.id)!; return (
              <motion.li key={l.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 py-2.5">
                <ProductImage sku={p.sku} image={p.image} name={p.name} className="size-12 shrink-0" imgClassName="p-1" fallbackSize="text-2xl" />
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{p.name}</b>
                  <input value={l.serial} onChange={(e) => setCart((c) => c.map((x) => x.id === l.id ? { ...x, serial: e.target.value } : x))} placeholder={`Serial no. · warranty ${p.warrantyMonths} mo`} className="w-full bg-transparent text-xs text-mut outline-none placeholder:text-gray-400" />
                </div>
                <div className="flex items-center rounded-lg border border-line text-sm"><button className="px-2" onClick={() => qty(l.id, -1)}>−</button><b className="w-5 text-center">{l.qty}</b><button className="px-2" onClick={() => qty(l.id, 1)}>+</button></div>
                <b className="w-24 text-right text-sm num">{rs(p.price * l.qty)}</b>
              </motion.li>); })}
          </AnimatePresence>
          {!cart.length && <li className="py-6 text-center text-sm text-mut">Scan or tap a product to start</li>}
        </ul>
        <div className="mt-2 space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><span className="text-mut">Subtotal</span><span className="num">{rs(subtotal)}</span></div>
          <div className="flex items-center justify-between"><span className="text-mut">Discount{role === "cashier" ? " (max 5%)" : ""}</span>
            <input type="number" min={0} step={100} value={discount || ""} onChange={(e) => setDiscount(Math.max(0, Math.min(subtotal, Number(e.target.value))))} placeholder="+ Add" className="w-28 rounded-md border border-line px-2 py-1 text-right text-sm" /></div>
          <div className="flex justify-between"><span className="text-mut">Sales tax (included)</span><span className="num">{rs(taxIncluded(total))}</span></div>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-gradient-to-r from-yellow-500 to-yellow-600 px-5 py-4 text-white shadow-md"><span>Total</span><b className="text-3xl tracking-tight num">{rs(total)}</b></div>

        <b className="mt-4 block text-sm">Payment</b>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {METHODS.map((m) => (
            <button key={m.id} disabled={m.id === "installment" && !planOk} onClick={() => { setMethod(m.id); if (m.id === "installment") setDown(Math.ceil(total * 0.35 / 100) * 100); }}
              className={cx("rounded-xl border px-2 py-3 text-xs font-semibold transition disabled:opacity-40", method === m.id ? (m.id === "installment" ? "border-transparent bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md" : "border-yellow-500 bg-yellow-50 text-yellow-800") : m.id === "installment" ? "border-orange-300 text-orange-700 hover:bg-orange-50" : "border-gray-200 hover:bg-yellow-50")}>
              <span className="block text-lg">{m.icon}</span>{m.label}
            </button>
          ))}
        </div>

        <AnimatePresence initial={false}>
          {isPlan && quote && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-3 space-y-2 rounded-xl bg-orange-50 p-3 text-sm">
                <div className="flex justify-between"><span>Down payment ({Math.round(quote.downPct * 100)}%)</span><b className="num">{rs(quote.downPayment)}</b></div>
                <input type="range" min={0} max={Math.floor(total * 0.9)} step={100} value={quote.downPayment} onChange={(e) => setDown(Math.max(minDown, Number(e.target.value)))} className="w-full accent-[var(--color-pay)]" aria-label="Down payment" />
                <div className="grid grid-cols-4 gap-1.5">{PLAN_MONTHS.map((m) => <button key={m} onClick={() => setMonths(m)} className={cx("rounded-md border py-1 text-xs", m === months ? "border-transparent bg-gradient-to-r from-amber-500 to-orange-600 text-white" : "border-gray-200 bg-white")}>{m} mo<br /><b>{rs(quotePlan({ cashPrice: total, downPayment: quote.downPayment, months: m }).monthly)}</b></button>)}</div>
                <p className="text-xs text-mut">{rs(quote.monthly)} × {months}, first due {new Date(addMonths(toISO(new Date()), 1)).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · service charge {rs(quote.serviceCharge)} · total {rs(quote.totalPayable)}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  <input value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} placeholder="Guarantor name" className="input px-2 py-1.5 text-xs" />
                  <input value={g.cnic} onChange={(e) => setG({ ...g, cnic: e.target.value })} placeholder="Guarantor CNIC" className="input px-2 py-1.5 text-xs" />
                  <input value={g.phone} onChange={(e) => setG({ ...g, phone: e.target.value })} placeholder="Mobile" className="input px-2 py-1.5 text-xs" />
                </div>
                <label className="flex items-center gap-2 text-xs">Down payment paid by
                  <select value={downMethod} onChange={(e) => setDownMethod(e.target.value as typeof downMethod)} className="rounded-md border border-line bg-white px-2 py-1">
                    {METHODS.filter((m) => m.id !== "installment").map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select></label>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2.5 text-sm font-semibold text-red-700">{error}</p>}
        <button disabled={!cart.length || pending} onClick={submit} className={cx("mt-4 w-full py-3.5 text-base", isPlan ? "btn-pay" : "btn-primary")}>
          {pending ? "Saving…" : isPlan && quote ? `Collect ${rs(quote.downPayment)} and create plan` : `Complete sale · ${rs(total)}`}
        </button>
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-800">🧾 FBR connected · invoice number and QR printed on the receipt · works offline and syncs later</p>
      </div>

      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => { setDone(null); searchRef.current?.focus(); }}>
            <motion.div initial={{ scale: 0.92, y: 10 }} animate={{ scale: 1, y: 0 }} className="card w-full max-w-sm p-6 text-center" onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto grid size-14 place-items-center rounded-full bg-green-100 text-2xl">✓</div>
              <b className="mt-3 block text-lg">Sale saved</b><p className="text-sm text-mut">Invoice {done}</p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Link href={`/receipt/${done}`} target="_blank" className="btn-dark">🖨 Print receipt</Link>
                <button className="btn-ghost" onClick={() => { setDone(null); searchRef.current?.focus(); }}>Next customer</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CustomerPicker({ cust, setCust }: { cust: Cust | null; setCust: (c: Cust | null) => void }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [list, setList] = useState<Cust[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", cnic: "" });
  const [err, setErr] = useState("");
  const [, start] = useTransition();
  if (cust && !open) return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3">
      <span className="grid size-9 place-items-center rounded-full bg-violet-100 text-sm">👤</span>
      <div className="flex-1 text-sm"><b>{cust.name}</b><div className="text-xs text-mut">{cust.phone} · {cust.activePlans} active plan{cust.activePlans === 1 ? "" : "s"} · {cust.overdue ? <span className="font-semibold text-red-700">{cust.overdue} overdue</span> : "good payer"}{!cust.cnic && " · no CNIC"}</div></div>
      <button className="text-sm font-semibold text-brand-ink" onClick={() => setOpen(true)}>Change</button>
    </div>
  );
  if (!open) return <button onClick={() => setOpen(true)} className="mt-3 w-full rounded-xl border border-dashed border-line p-3 text-left text-sm text-mut hover:border-brand">👤 Walk-in customer · <span className="font-semibold text-brand-ink">add or find customer</span></button>;
  return (
    <div className="mt-3 rounded-xl border border-brand p-3">
      {!adding ? <>
        <input autoFocus value={term} placeholder="Name, phone or CNIC" className="input py-2" onChange={(e) => { setTerm(e.target.value); const v = e.target.value; start(async () => setList(await findCustomers(v))); }} />
        <ul className="mt-2 max-h-48 overflow-y-auto text-sm">
          {list.map((c) => <li key={c.id}><button className="w-full rounded-md px-2 py-1.5 text-left hover:bg-gray-50" onClick={() => { setCust(c); setOpen(false); }}><b>{c.name}</b> <span className="text-mut">{c.phone}</span>{c.overdue > 0 && <span className="pill-bad ml-2">{c.overdue} overdue</span>}</button></li>)}
        </ul>
        <div className="mt-2 flex justify-between text-sm"><button className="font-semibold text-brand-ink" onClick={() => setAdding(true)}>+ New customer</button><button className="text-mut" onClick={() => { setCust(null); setOpen(false); }}>Walk-in</button></div>
      </> : <>
        <div className="grid gap-2">
          <input placeholder="Full name" className="input py-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Mobile 03001234567" className="input py-2" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input placeholder="CNIC (needed for installments)" className="input py-2" value={form.cnic} onChange={(e) => setForm({ ...form, cnic: e.target.value })} />
        </div>
        {err && <p className="mt-1 text-xs font-semibold text-red-700">{err}</p>}
        <div className="mt-2 flex gap-2"><button className="btn-primary flex-1 py-2" onClick={() => start(async () => { const r = await createCustomer(form); if (r.error) setErr(r.error); else { setCust(r.customer!); setOpen(false); setAdding(false); } })}>Save customer</button><button className="btn-ghost py-2" onClick={() => setAdding(false)}>Back</button></div>
      </>}
    </div>
  );
}
