"use client";
import { useRouter } from "next/navigation";
import { rs } from "@store/core";
import { cx } from "@store/ui";

export interface PickOption { slug: string; name: string; price: number }

/** Two dropdowns that choose which products to compare. Changing either one reloads the comparison. */
export function ComparePicker({ options, a, b, category, className = "" }: { options: PickOption[]; a?: string; b?: string; category: string; className?: string }) {
  const router = useRouter();
  const go = (na?: string, nb?: string) => {
    const u = new URLSearchParams({ category });
    if (na) u.set("a", na);
    if (nb) u.set("b", nb);
    router.push(`/compare?${u}`, { scroll: false });
  };
  const select = (value: string | undefined, other: string | undefined, onChange: (v: string) => void, label: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="input cursor-pointer font-medium">
        <option value="" disabled>Choose a product…</option>
        {options.map((o) => <option key={o.slug} value={o.slug} disabled={o.slug === other}>{o.name} · {rs(o.price)}</option>)}
      </select>
    </label>
  );
  return (
    <div className={cx("grid gap-3 sm:grid-cols-2", className)}>
      {select(a, b, (v) => go(v, b), "First product")}
      {select(b, a, (v) => go(a, v), "Second product")}
    </div>
  );
}
