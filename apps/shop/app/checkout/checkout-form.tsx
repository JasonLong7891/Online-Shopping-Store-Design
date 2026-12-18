"use client";
import { useActionState, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { quotePlan, minDownPayment, rs, PLAN_MONTHS, cx } from "./client-utils";
import { BadgeCheck, CreditCard, Landmark, Lock, Smartphone, Zap } from "lucide-react";
import { ProductImage } from "@store/ui";
import { placeOrder, type CheckoutState } from "./actions";

interface Item { id: number; sku: string; name: string; image: string; price: number; qty: number; eligible: boolean }
interface StoreOpt { id: number; name: string; city: string; ok: boolean }
interface Props {
  buy: number | null; items: Item[]; total: number; stores: StoreOpt[]; eligible: boolean;
  initial: { mode: "full" | "installment"; down: number; months: number };
  me: { name: string; phone: string; city: string; address: string; cnic: string } | null;
}
const METHODS = [
  { id: "card", label: "Debit / credit card", icon: <CreditCard className="size-4 text-gray-700" />, note: "Visa, Mastercard, UnionPay" },
  { id: "jazzcash", label: "JazzCash", icon: <Smartphone className="size-4 text-red-600" />, note: "Wallet or app" },
  { id: "easypaisa", label: "Easypaisa", icon: <Smartphone className="size-4 text-green-600" />, note: "Wallet or app" },
  { id: "raast", label: "Raast", icon: <Zap className="size-4 text-yellow-600" />, note: "Instant bank transfer" },
];

export function CheckoutForm({ buy, items, total, stores, eligible, initial, me }: Props) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, {});
  const [mode, setMode] = useState(initial.mode);
  const [down, setDown] = useState(initial.down);
  const [months, setMonths] = useState(initial.months);
  const [method, setMethod] = useState("jazzcash");
  const [storeId, setStoreId] = useState(stores.find((s) => s.ok)?.id ?? 0);
  const min = minDownPayment(total);
  const quote = useMemo(() => quotePlan({ cashPrice: total, downPayment: Math.max(down, min), months }), [total, down, months, min]);
  const payNow = mode === "installment" ? quote.downPayment : total;
  const err = (f: string) => state.field === f ? "border-bad ring-4 ring-red-100" : "";

  return (
    <form action={action} className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
      {buy && <input type="hidden" name="buy" value={buy} />}
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="down" value={quote.downPayment} />
      <input type="hidden" name="months" value={months} />
      <input type="hidden" name="method" value={method} />
      <input type="hidden" name="storeId" value={storeId} />
      <div className="space-y-5">
        <Step n={1} title="How do you want to pay?">
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice active={mode === "full"} onClick={() => setMode("full")} title="Pay in full" note={`${rs(total)} today`} />
            <Choice active={mode === "installment"} disabled={!eligible} onClick={() => setMode("installment")} title="Easy installments" note={eligible ? `30% down, then from ${rs(quotePlan({ cashPrice: total, downPayment: min, months: 12 }).monthly)}/mo` : "Not available for these items"} accent />
          </div>
          <AnimatePresence initial={false}>
            {mode === "installment" && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-4 rounded-xl border border-orange-100 bg-orange-50/70 p-4">
                  <div className="flex items-center justify-between text-sm"><span>Down payment</span><b className="num">{rs(quote.downPayment)} ({Math.round(quote.downPct * 100)}%)</b></div>
                  <input type="range" min={0} max={Math.floor(total * 0.9)} step={100} value={Math.max(down, min)} onChange={(e) => setDown(Math.max(min, Number(e.target.value)))} className="mt-2 w-full cursor-pointer accent-[var(--color-pay)]" aria-label="Down payment" />
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {PLAN_MONTHS.map((m) => (
                      <button type="button" key={m} onClick={() => setMonths(m)} className={cx("rounded-xl border px-1 py-2 text-xs transition-all", m === months ? "border-transparent bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md" : "border-gray-200 bg-white hover:border-orange-300")}>
                        <b className="block text-sm">{m} mo</b>{rs(quotePlan({ cashPrice: total, downPayment: quote.downPayment, months: m }).monthly)}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-mut">{rs(quote.monthly)} × {months} months · service charge {quote.markupBps / 100}% ({rs(quote.serviceCharge)}) · total payable {rs(quote.totalPayable)}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Step>

        <Step n={2} title="Your details">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name"><input name="name" required defaultValue={me?.name} className={cx("input", err("name"))} /></Field>
            <Field label="Mobile number"><input name="phone" required defaultValue={me?.phone} placeholder="03001234567" inputMode="tel" className={cx("input", err("phone"))} /></Field>
            <Field label="City"><input name="city" defaultValue={me?.city ?? "Lahore"} className="input" /></Field>
            <Field label="Address (for delivery)"><input name="address" defaultValue={me?.address} className="input" /></Field>
            {mode === "installment" && <Field label="CNIC"><input name="cnic" defaultValue={me?.cnic} placeholder="35202-1234567-1" className={cx("input", err("cnic"))} /></Field>}
            {!me && <Field label="Create a password (optional, to track orders)"><input name="password" type="password" autoComplete="new-password" className={cx("input", err("password"))} /></Field>}
          </div>
          {mode === "installment" && (
            <div className="mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50/60 p-4">
              <b className="text-sm">Guarantor</b><p className="text-xs text-mut">Someone who knows you and agrees to be contacted if payments are missed.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Field label="Name"><input name="gName" className={cx("input", err("gName"))} /></Field>
                <Field label="CNIC"><input name="gCnic" placeholder="35202-…" className={cx("input", err("gCnic"))} /></Field>
                <Field label="Mobile"><input name="gPhone" placeholder="03…" className="input" /></Field>
              </div>
            </div>
          )}
        </Step>

        <Step n={3} title={mode === "installment" ? "Pay the down payment with" : "Pay with"}>
          <div className="grid gap-3 sm:grid-cols-2">
            {METHODS.map((m) => <Choice key={m.id} active={method === m.id} onClick={() => setMethod(m.id)} title={<span className="inline-flex items-center gap-2">{m.icon}{m.label}</span>} note={m.note} />)}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-mut"><Lock className="size-3.5" />Payments are processed by PayFast. We never see your card number or wallet PIN.</p>
        </Step>

        <Step n={4} title="Pick up or deliver from">
          <div className="grid gap-3 sm:grid-cols-3">
            {stores.map((s) => <Choice key={s.id} active={storeId === s.id} disabled={!s.ok} onClick={() => setStoreId(s.id)} title={<span className="inline-flex items-center gap-2"><Landmark className="size-4 text-yellow-600" />{s.name}</span>} note={s.ok ? `${s.city} · in stock` : "Not enough stock"} />)}
          </div>
        </Step>
      </div>

      <aside className="lg:sticky lg:top-44 h-fit space-y-4">
        <div className="card overflow-hidden">
          <div className="border-b bg-yellow-50 p-4"><h2 className="text-lg font-semibold">Order summary</h2></div>
          <div className="p-5">
          <ul className="space-y-3">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 text-sm">
                <ProductImage sku={i.sku} image={i.image} name={i.name} className="size-14 shrink-0" imgClassName="p-1" fallbackSize="text-2xl" />
                <span className="flex-1">{i.name} <span className="text-mut">× {i.qty}</span></span><b className="num">{rs(i.price * i.qty)}</b>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
            <Row k="Cash price" v={rs(total)} />
            {mode === "installment" && <><Row k={`Monthly × ${months}`} v={rs(quote.monthly)} /><Row k="Total payable" v={rs(quote.totalPayable)} /></>}
            <div className="flex justify-between pt-2 text-base"><b>Pay now</b><b className="text-xl num">{rs(payNow)}</b></div>
          </div>
          {state.error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{state.error}</p>}
          <button disabled={pending || !storeId} className={cx("mt-4 w-full py-3.5", mode === "installment" ? "btn-pay" : "btn-primary")}>
            {pending ? "Processing…" : `Pay ${rs(payNow)}`}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-mut"><BadgeCheck className="size-3.5 text-green-600" />You get an FBR-verified invoice with QR code</p>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return <section className="card p-5 md:p-6"><h2 className="mb-4 flex items-center gap-3 text-lg font-semibold"><span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 text-sm font-bold text-white shadow-sm">{n}</span>{title}</h2>{children}</section>;
}
function Choice({ active, disabled, onClick, title, note, accent }: { active: boolean; disabled?: boolean; onClick: () => void; title: React.ReactNode; note: string; accent?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className={cx("rounded-xl border-2 p-3.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40", active ? (accent ? "border-orange-500 bg-orange-50 shadow-sm" : "border-yellow-500 bg-yellow-50 shadow-sm") : "border-gray-100 bg-white hover:border-yellow-200")}>
      <b className="block text-sm">{title}</b><span className="text-xs text-mut">{note}</span>
    </button>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="label">{label}</span>{children}</label>; }
function Row({ k, v }: { k: string; v: string }) { return <div className="flex justify-between"><span className="text-mut">{k}</span><span className="num">{v}</span></div>; }
