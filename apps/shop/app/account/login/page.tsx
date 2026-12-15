"use client";
import { useActionState } from "react";
import Link from "next/link";
import { signIn, type FormState } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="text-2xl font-extrabold tracking-tight">Sign in</h1>
      <p className="text-sm text-mut">Track your orders and pay installments online.</p>
      <form action={action} className="card mt-6 space-y-4 p-6">
        <label className="block"><span className="label">Mobile number</span><input name="phone" required inputMode="tel" placeholder="03001234567" className="input" /></label>
        <label className="block"><span className="label">Password</span><input name="password" type="password" required className="input" /></label>
        {state.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full">{pending ? "Signing in…" : "Sign in"}</button>
        <p className="text-center text-xs text-mut">New here? You can create a password at checkout. <Link href="/shop" className="text-brand">Shop now</Link></p>
      </form>
    </div>
  );
}
