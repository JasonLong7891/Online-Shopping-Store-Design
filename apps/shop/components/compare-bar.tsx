"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftRight, Plus, X } from "lucide-react";
import { rs } from "@store/core";
import { ProductImage } from "@store/ui";
import { clearCompare, compareHref, MAX_COMPARE, toggleCompare, useCompare } from "@/lib/compare";

/** Floating tray that collects products to compare, then opens the comparison page. */
export function CompareBar() {
  const { items, notice } = useCompare();
  const path = usePathname();
  const show = items.length > 0 && !path.startsWith("/compare");
  const cat = items[0];
  const diff = items.length === 2 ? Math.abs(items[0].price - items[1].price) : 0;
  return (
    <>
    {show && <div aria-hidden className="h-40 sm:h-28" />}
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 120, opacity: 0 }} transition={{ type: "spring", damping: 24, stiffness: 260 }}
          className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-6 sm:pb-5" role="region" aria-label="Compare products">
          <div className="mx-auto max-w-4xl rounded-2xl border border-gray-100 bg-white/95 p-3 shadow-2xl backdrop-blur-md sm:p-4">
            {notice && <p className="mb-2 rounded-lg bg-yellow-50 px-3 py-1.5 text-xs font-medium text-yellow-800">{notice}</p>}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:w-36 sm:flex-col sm:items-start sm:gap-0.5">
                <span className="inline-flex items-center gap-1.5"><ArrowLeftRight className="size-4 text-yellow-600" />Compare</span>
                <span className="text-xs font-normal text-gray-500">{cat.categoryName} · {items.length}/{MAX_COMPARE}</span>
              </div>
              <div className="grid flex-1 grid-cols-2 gap-2">
                {Array.from({ length: MAX_COMPARE }).map((_, i) => {
                  const it = items[i];
                  return it ? (
                    <div key={it.id} className="relative flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50/60 p-2">
                      <ProductImage sku={it.sku} image={it.image} name={it.name} className="size-11 shrink-0 bg-white" imgClassName="p-1" fallbackSize="text-xl" />
                      <div className="min-w-0 pr-5"><div className="truncate text-xs font-semibold text-gray-900">{it.name}</div><div className="text-xs font-bold text-yellow-700 num">{rs(it.price)}</div></div>
                      <button type="button" onClick={() => toggleCompare(it)} className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full text-gray-400 hover:bg-white hover:text-gray-700" aria-label={`Remove ${it.name}`}><X className="size-3.5" /></button>
                    </div>
                  ) : (
                    <Link key={`empty-${i}`} href={`/shop?category=${cat.category}`} className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-gray-200 p-2 text-xs font-semibold text-gray-500 transition hover:border-yellow-300 hover:text-yellow-700">
                      <Plus className="size-4" />Pick another {cat.categoryName.toLowerCase().replace(/s$/, "")}
                    </Link>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={clearCompare} className="btn-ghost px-3 py-2 text-xs">Clear</button>
                {items.length === MAX_COMPARE
                  ? <Link href={compareHref(items)} className="btn-primary flex-1 whitespace-nowrap px-4 py-2.5 sm:flex-none">Compare now{diff > 0 && <span className="hidden rounded-md bg-white/20 px-1.5 py-0.5 text-[11px] lg:inline">{rs(diff)} apart</span>}</Link>
                  : <span className="btn flex-1 cursor-default whitespace-nowrap bg-gray-100 px-4 py-2.5 text-gray-400 sm:flex-none">Add 1 more</span>}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
