"use client";
import { useActionState, useState } from "react";
import { rs } from "@store/core";
import { payInstallment, type FormState } from "./actions";

export function PayForm({ planId, nextAmount, outstanding }: { planId: number; nextAmount: number; outstanding: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(payInstallment, {});
  const [amount, setAmount] = useState(nextAmount);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="planId" value={planId} />
      <label><span className="label">Amount</span>
        <select name="amount" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="input w-auto">
          <option value={nextAmount}>Next due · {rs(nextAmount)}</option>
          {outstanding !== nextAmount && <option value={outstanding}>Pay off everything · {rs(outstanding)}</option>}
        </select>
      </label>
      <label><span className="label">Pay with</span>
        <select name="method" defaultValue="jazzcash" className="input w-auto">
          <option value="jazzcash">JazzCash</option><option value="easypaisa">Easypaisa</option><option value="raast">Raast</option><option value="card">Card</option>
        </select>
      </label>
      <button disabled={pending} className="btn-pay">{pending ? "Paying…" : `Pay ${rs(amount)}`}</button>
      {state.error && <p className="w-full text-sm font-semibold text-red-700">{state.error}</p>}
      {state.ok && <p className="w-full text-sm font-semibold text-green-700">{state.ok}</p>}
    </form>
  );
}
