"use client";
import { useTransition } from "react";
import { switchStore } from "@/app/(app)/actions";
export function StorePicker({ stores }: { stores: { id: number; name: string }[] }) {
  const [pending, start] = useTransition();
  return <div className="flex flex-wrap justify-center gap-3">{stores.map((s) => <button key={s.id} disabled={pending} onClick={() => start(() => switchStore(String(s.id)))} className="btn-primary px-6 py-3">🏬 {s.name}</button>)}</div>;
}
