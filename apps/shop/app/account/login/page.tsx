"use client";
import { useActionState } from "react";
import Link from "next/link";
import { CalendarCheck, Loader2, Lock, Phone, Receipt } from "lucide-react";
import { signIn, type FormState } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <div className="relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_0%,#fef9c3_0%,rgba(255,255,255,0)_70%)]" aria-hidden />
      <div className="relative mx-auto max-w-md px-4 py-16 md:py-24">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tighter text-gradient">Welcome back</h1>
          <p className="mt-2 text-gray-600">Track your orders and pay installments online.</p>
        </div>
        <form action={action} className="card mt-8 space-y-4 p-6 md:p-8">
          <label className="block"><span className="label">Mobile number</span>
            <span className="relative block"><Phone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><input name="phone" required inputMode="tel" placeholder="03001234567" className="input pl-9" /></span>
          </label>
          <label className="block"><span className="label">Password</span>
            <span className="relative block"><Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><input name="password" type="password" required className="input pl-9" /></span>
          </label>
          {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{state.error}</p>}
          <button disabled={pending} className="btn-primary w-full py-3 text-base">{pending ? <><Loader2 className="size-4 animate-spin" />Signing in…</> : "Sign in"}</button>
          <p className="text-center text-xs text-gray-500">New here? You can create a password at checkout. <Link href="/shop" className="font-semibold text-yellow-700 hover:text-yellow-800">Shop now</Link></p>
        </form>
        <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-gray-600">
          <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-sm"><span className="icon-chip size-8"><CalendarCheck className="size-4" /></span>See every due date</div>
          <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-sm"><span className="icon-chip size-8"><Receipt className="size-4" /></span>FBR receipts</div>
        </div>
      </div>
    </div>
  );
}
