"use client";
import { ArrowLeftRight, Check } from "lucide-react";
import { cx } from "@store/ui";
import { toggleCompare, useCompare, type CompareItem } from "@/lib/compare";

/** "Compare" switch on product cards and product pages. */
export function CompareToggle({ item, className = "" }: { item: CompareItem; className?: string }) {
  const { items } = useCompare();
  const on = items.some((i) => i.id === item.id);
  return (
    <button type="button" onClick={() => toggleCompare(item)} aria-pressed={on}
      className={cx("inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold transition-colors",
        on ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-300" : "text-gray-500 hover:bg-gray-50 hover:text-yellow-700", className)}>
      <span className={cx("grid size-4 place-items-center rounded border", on ? "border-yellow-600 bg-yellow-600 text-white" : "border-gray-300 bg-white")}>
        {on ? <Check className="size-3" strokeWidth={3} /> : null}
      </span>
      {on ? "Added to compare" : <><ArrowLeftRight className="size-3.5" />Compare price</>}
    </button>
  );
}
