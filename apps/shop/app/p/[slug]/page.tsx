import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { q } from "@store/db";
import { rs } from "@store/core";
import { ProductArt } from "@store/ui";
import { AddToCart } from "@/components/add-to-cart";
import { ProductBuy } from "@/components/product-buy";

type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const p = await q.productBySlug((await params).slug);
  return { title: p?.name ?? "Product" };
}

export default async function ProductPage({ params }: { params: P }) {
  const p = await q.productBySlug((await params).slug);
  if (!p) notFound();
  const total = p.stock.reduce((s, r) => s + r.qty, 0);
  const specs = Object.entries(p.specs ?? {});
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
      <nav className="text-sm text-mut"><Link href="/">Home</Link> / <Link href={`/shop?category=${p.category.slug}`}>{p.category.name}</Link> / <span className="text-ink">{p.name}</span></nav>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <ProductArt emoji={p.image} seed={p.id} className="h-[420px]" size="text-[160px]" />
          <div className="mt-3 grid grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => <ProductArt key={i} emoji={p.image} seed={p.id + i + 1} className={`h-24 ${i === 0 ? "ring-2 ring-brand" : ""}`} size="text-4xl" />)}
          </div>
          {specs.length > 0 && (
            <div className="card mt-6 p-5">
              <b>Specifications</b>
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                {specs.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-gray-100 py-1.5"><dt className="text-mut">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
              </dl>
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div>
            <div className="text-sm font-semibold text-brand">{p.brand}</div>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">{p.name}</h1>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="pill-neutral">SKU {p.sku}</span>
              {p.yearOfManufacture && <span className="pill-neutral">Made in {p.yearOfManufacture}</span>}
              <span className="pill-ok">🛡️ {p.warrantyMonths}-month warranty</span>
            </div>
            <div className="mt-4 flex items-baseline gap-3"><span className="text-3xl font-extrabold num">{rs(p.salePrice)}</span><span className="text-sm text-mut">cash price, sales tax included</span></div>
          </div>
          <div className="flex gap-3">
            <div className="flex-1"><AddToCart productId={p.id} disabled={total <= 0} /></div>
            {total > 0 && <Link href={`/checkout?buy=${p.id}&mode=full`} className="btn-primary flex-1">Buy now, pay in full</Link>}
          </div>
          <ProductBuy productId={p.id} price={p.salePrice} eligible={p.installmentEligible} inStock={total > 0} />
          <div className="card p-5">
            <b>Availability in our stores</b>
            <ul className="mt-3 space-y-2 text-sm">
              {p.stock.map((s) => (
                <li key={s.storeId} className="flex items-center justify-between">
                  <span>🏬 {s.store}, {s.city}</span>
                  {s.qty <= 0 ? <span className="pill-bad">Out of stock</span> : s.qty <= 3 ? <span className="pill-warn">Only {s.qty} left</span> : <span className="pill-ok">In stock · pick up today</span>}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-5 text-sm">
            <b>Warranty</b>
            <p className="mt-1 text-mut">{p.warrantyDetails || `${p.warrantyMonths} months official brand warranty.`}</p>
            {p.description && <><b className="mt-4 block">About this product</b><p className="mt-1 text-mut">{p.description}</p></>}
          </div>
        </div>
      </div>
    </div>
  );
}
