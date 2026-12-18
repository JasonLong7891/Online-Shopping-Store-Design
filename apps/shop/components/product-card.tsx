import Link from "next/link";
import { ProductImage } from "@store/ui";
import { rs, fromPerMonth } from "@store/core";
import { AddToCart } from "./add-to-cart";
import { CompareToggle } from "./compare-toggle";

export interface CardProduct { id: number; sku?: string; slug: string; name: string; brand?: string; salePrice: number; image: string; stock: number; installmentEligible: boolean; warrantyMonths?: number; category?: string; categorySlug?: string }

export function ProductCard({ p, rank }: { p: CardProduct; i?: number; rank?: number }) {
  const low = p.stock > 0 && p.stock <= 3;
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/p/${p.slug}`} className="relative block p-3 pb-0">
        <ProductImage sku={p.sku} image={p.image} name={p.name} className="aspect-square w-full"
          imgClassName="p-5 transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute left-5 top-5 flex flex-col items-start gap-1.5">
          {rank !== undefined && rank < 3 && <span className="pill-brand shadow-sm">#{rank + 1} best seller</span>}
          {p.installmentEligible && <span className="pill bg-white/95 text-orange-700 shadow-sm ring-1 ring-orange-600/15">From {rs(fromPerMonth(p.salePrice))}/mo</span>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4 pt-3">
        {p.brand && <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{p.brand}</div>}
        <Link href={`/p/${p.slug}`} className="mt-0.5 line-clamp-2 min-h-[2.6rem] text-sm font-semibold leading-snug text-gray-900 transition-colors hover:text-yellow-700">{p.name}</Link>
        <div className="mt-2 text-xl font-extrabold tracking-tight text-gray-900 num">{rs(p.salePrice)}</div>
        {p.installmentEligible
          ? <div className="text-xs text-gray-500">or {rs(Math.ceil(p.salePrice * 0.3 / 100) * 100)} down + 12 months</div>
          : <div className="text-xs text-gray-500">Pay in full · card, wallet or cash</div>}
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium">
          <span className={`size-2 rounded-full ${p.stock <= 0 ? "bg-red-500" : low ? "bg-amber-500" : "bg-green-500"}`} />
          <span className={p.stock <= 0 ? "text-red-700" : low ? "text-amber-700" : "text-green-700"}>{p.stock <= 0 ? "Out of stock" : low ? `Only ${p.stock} left` : "In stock · pick up today"}</span>
        </div>
        <div className="mt-auto pt-4"><AddToCart productId={p.id} disabled={p.stock <= 0} className="btn-primary w-full py-2" /></div>
        {p.categorySlug && (
          <div className="mt-2 flex justify-center">
            <CompareToggle item={{ id: p.id, slug: p.slug, sku: p.sku, name: p.name, image: p.image, price: p.salePrice, category: p.categorySlug, categoryName: p.category ?? "" }} />
          </div>
        )}
      </div>
    </div>
  );
}
