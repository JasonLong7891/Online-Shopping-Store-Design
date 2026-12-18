"use client";
import { useActionState } from "react";
import { login } from "./actions";
export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<{ error?: string }, FormData>(login, {});
  return (
    <form action={action} className="card space-y-4 p-6 md:p-8">
      <input type="hidden" name="next" value={next} />
      <label className="block"><span className="label">Work email</span><input name="email" type="email" required autoComplete="username" className="input" /></label>
      <label className="block"><span className="label">Password</span><input name="password" type="password" required autoComplete="current-password" className="input" /></label>
      {state.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full py-3">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
