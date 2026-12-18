"use client";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calculator } from "lucide-react";
import { quotePlan, minDownPayment, rs, PLAN_MONTHS, addMonths, toISO } from "@store/core";

/** Interactive installment calculator. The slider cannot go below the 30% minimum. */
export function PlanBuilder({ price, onApply }: { price: number; onApply?: (down: number, months: number) => void }) {
  const min = minDownPayment(price);
  const step = 100;
  const minRounded = Math.ceil(min / step) * step;
  const max = Math.floor(price * 0.9 / step) * step;
  const [down, setDown] = useState(Math.ceil(price * 0.35 / step) * step);
  const [months, setMonths] = useState<number>(12);
  const q = useMemo(() => quotePlan({ cashPrice: price, downPayment: Math.max(down, min), months }), [price, down, months, min]);
  const firstDue = addMonths(toISO(new Date()), 1);
  const pctMin = (minRounded / price) * 100;
  return (
    <div className="card overflow-hidden ring-1 ring-orange-200">
      <div className="flex items-center justify-between border-b border-orange-100 bg-gradient-to-r from-yellow-50 to-orange-50 p-4">
        <div className="flex items-center gap-2"><Calculator className="size-5 text-orange-600" /><h2 className="text-lg font-semibold">Build your installment plan</h2></div>
        <span className="pill-pay">Min 30% down</span>
      </div>
      <div className="p-5">
      <div className="flex items-baseline justify-between"><span className="text-sm text-mut">Down payment</span>
        <b className="text-lg num">{rs(q.downPayment)} <span className="text-sm font-medium text-mut">({Math.round(q.downPct * 100)}%)</span></b></div>
      <div className="relative mt-3">
        <div className="pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 rounded-l-full bg-red-200" style={{ width: `${pctMin}%` }} title="Below 30% is not allowed" />
        <input type="range" aria-label="Down payment" min={0} max={max} step={step} value={down}
          onChange={(e) => setDown(Math.max(minRounded, Number(e.target.value)))}
          className="relative w-full cursor-pointer accent-[var(--color-pay)]" />
      </div>
      <div className="flex justify-between text-xs text-mut"><span>30% · {rs(minRounded)}</span><span>90%</span></div>
      <div className="mt-4 text-sm text-mut">Pay the rest over</div>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {PLAN_MONTHS.map((m) => {
          const mq = quotePlan({ cashPrice: price, downPayment: q.downPayment, months: m });
          return (
            <button key={m} type="button" onClick={() => setMonths(m)}
              className={`rounded-xl border px-1 py-2.5 text-center transition-all duration-200 ${m === months ? "border-transparent bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md" : "border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-50"}`}>
              <b className="block text-sm">{m} months</b><span className="text-[11px] opacity-75 num">{rs(mq.monthly)}/mo</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-orange-100 bg-orange-50/70 p-3.5">
        <div><div className="text-xs text-mut">Today</div><b className="num">{rs(q.downPayment)}</b></div>
        <div><div className="text-xs text-mut">Then monthly × {q.months}</div>
          <AnimatePresence mode="popLayout"><motion.b key={q.monthly} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} className="block text-lg text-orange-600 num">{rs(q.monthly)}</motion.b></AnimatePresence></div>
        <div><div className="text-xs text-mut">Total payable</div><b className="num">{rs(q.totalPayable)}</b></div>
      </div>
      <p className="mt-2 text-xs text-mut">Includes {q.markupBps / 100}% service charge for {q.months} months. Cash price {rs(price)}. First payment due {new Date(firstDue).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. Needs your CNIC and one guarantor.</p>
      {onApply && <button type="button" className="btn-pay mt-4 w-full py-3.5 text-base" onClick={() => onApply(q.downPayment, q.months)}>Apply for this plan · {rs(q.downPayment)} today</button>}
      </div>
    </div>
  );
}
