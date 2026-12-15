"use client";
import { useTransition } from "react";
import { switchStore } from "@/app/(app)/actions";

export function StoreSwitcher({ value, stores, allowAll }: { value: string; stores: { id: number; name: string }[]; allowAll: boolean }) {
  const [pending, start] = useTransition();
  return (
    <label className="flex items-center gap-2 rounded-xl border-[1.5px] border-brand bg-white px-3 py-2 text-sm font-semibold">
      <span aria-hidden>🏬</span>
      <select aria-label="Store" value={value} disabled={pending || (!allowAll && stores.length < 2)} onChange={(e) => start(() => switchStore(e.target.value))} className="cursor-pointer bg-transparent outline-none">
        {allowAll && <option value="all">All stores ({stores.length})</option>}
        {stores.map((s) => <option key={s.id} value={s.id}>{s.name} store</option>)}
      </select>
    </label>
  );
}
