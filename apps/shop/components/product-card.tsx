import Link from "next/link";
import { ProductArt } from "@store/ui";
import { rs, fromPerMonth } from "@store/core";
import { AddToCart } from "./add-to-cart";

export interface CardProduct { id: number; slug: string; name: string; salePrice: number; image: string; stock: number; installmentEligible: boolean }

export function ProductCard({ p, i = 0 }: { p: CardProduct; i?: number }) {
  const low = p.stock > 0 && p.stock <= 3;
  return (
    <div className="card lift group relative flex flex-col p-3">
      <Link href={`/p/${p.slug}`} className="relative block">
        <ProductArt emoji={p.image} seed={i} className="h-44 transition duration-300 group-hover:scale-[1.02]" />
        {p.installmentEligible && <span className="pill-pay absolute left-2.5 top-2.5">From {rs(fromPerMonth(p.salePrice))}/mo</span>}
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <Link href={`/p/${p.slug}`} className="line-clamp-2 min-h-[2.6rem] text-sm font-semibold leading-snug hover:text-brand">{p.name}</Link>
        <div className="mt-1.5 text-lg font-extrabold num">{rs(p.salePrice)}</div>
        {p.installmentEligible
          ? <div className="text-xs text-mut">or 30% down {rs(Math.ceil(p.salePrice * 0.3 / 100) * 100)} + 12 months</div>
          : <div className="text-xs text-mut">Pay in full · card, wallet or cash</div>}
        <div className="mt-2">
          {p.stock <= 0 ? <span className="pill-bad">● Out of stock</span> : low ? <span className="pill-warn">● Only {p.stock} left</span> : <span className="pill-ok">● In stock</span>}
        </div>
        <div className="mt-3"><AddToCart productId={p.id} disabled={p.stock <= 0} /></div>
      </div>
    </div>
  );
}
