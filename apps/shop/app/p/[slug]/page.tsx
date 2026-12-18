import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeftRight, BadgeCheck, CalendarClock, ChevronRight, ClipboardList, CreditCard, MapPin, ShieldCheck, Store, Truck } from "lucide-react";
import { q } from "@store/db";
import { rs, fromPerMonth } from "@store/core";
import { PRODUCT_MEDIA, ProductGallery, ProductImage } from "@store/ui";
import { AddToCart } from "@/components/add-to-cart";
import { ProductBuy } from "@/components/product-buy";
import { CompareToggle } from "@/components/compare-toggle";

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
  const media = PRODUCT_MEDIA[p.sku];
  // Closest in price first: those are the ones people actually weigh against each other.
  const [sameCat, cats] = await Promise.all([q.listProducts({ category: p.category.slug, sort: "popular", limit: 300 }), q.listCategories()]);
  const others = sameCat.filter((o) => o.id !== p.id).sort((a, b) => Math.abs(a.salePrice - p.salePrice) - Math.abs(b.salePrice - p.salePrice)).slice(0, 4);
  const parent = p.category.parentId ? cats.find((c) => c.id === p.category.parentId) : undefined;
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 md:px-6">
        <nav className="flex flex-wrap items-center gap-1 text-xs text-gray-500">
          <Link href="/" className="hover:text-yellow-600">Home</Link><ChevronRight className="size-3" />
          {parent && <><Link href={`/shop?category=${parent.slug}`} className="hover:text-yellow-600">{parent.name}</Link><ChevronRight className="size-3" /></>}
          <Link href={`/shop?category=${p.category.slug}`} className="hover:text-yellow-600">{p.category.name}</Link><ChevronRight className="size-3" />
          <span className="text-gray-900">{p.name}</span>
        </nav>

        <div className="mt-5 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-6">
            <ProductGallery sku={p.sku} image={p.image} name={p.name} />
            {media && <p className="text-xs text-gray-400">Photos: {media.model}. Colour and finish can vary by batch.</p>}
            {specs.length > 0 && (
              <div className="card overflow-hidden">
                <div className="flex items-center gap-2 border-b bg-yellow-50 p-4"><ClipboardList className="size-5 text-yellow-600" /><h2 className="text-lg font-semibold">Specifications</h2></div>
                <dl className="divide-y divide-gray-100">
                  {[["Brand", p.brand], ["Model / SKU", p.sku], ...specs, ["Warranty", `${p.warrantyMonths} months`]].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[140px_1fr] gap-4 px-5 py-3 text-sm sm:grid-cols-[180px_1fr]"><dt className="text-gray-500">{k}</dt><dd className="font-medium text-gray-900">{v}</dd></div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div>
              <Link href={`/shop?q=${encodeURIComponent(p.brand)}`} className="text-sm font-semibold uppercase tracking-wider text-yellow-700 hover:text-yellow-800">{p.brand}</Link>
              <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-gray-900 md:text-4xl">{p.name}</h1>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="pill-neutral">SKU {p.sku}</span>
                {p.yearOfManufacture && <span className="pill-neutral">Made in {p.yearOfManufacture}</span>}
                <span className="pill-ok"><ShieldCheck className="size-3" />{p.warrantyMonths}-month warranty</span>
                <span className="pill-info"><BadgeCheck className="size-3" />FBR invoice</span>
              </div>
              <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-4xl font-extrabold tracking-tight text-gray-900 num">{rs(p.salePrice)}</span>
                <span className="text-sm text-gray-500">cash price, sales tax included</span>
              </div>
              {p.installmentEligible && <p className="mt-1 text-sm text-gray-600">or from <b className="text-orange-600">{rs(fromPerMonth(p.salePrice))}/month</b> with 30% down</p>}
              <div className="mt-3"><CompareToggle item={{ id: p.id, slug: p.slug, sku: p.sku, name: p.name, image: p.image, price: p.salePrice, category: p.category.slug, categoryName: p.category.name }} /></div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1"><AddToCart productId={p.id} disabled={total <= 0} className="btn-primary w-full py-3.5 text-base" /></div>
              {total > 0 && <Link href={`/checkout?buy=${p.id}&mode=full`} className="btn-dark flex-1 py-3.5 text-base"><CreditCard className="size-4" />Buy now, pay in full</Link>}
            </div>

            <ProductBuy productId={p.id} price={p.salePrice} eligible={p.installmentEligible} inStock={total > 0} />

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b bg-yellow-50 p-4">
                <div className="flex items-center gap-2"><Store className="size-5 text-yellow-600" /><h2 className="text-lg font-semibold">Availability in our stores</h2></div>
                {total > 0 ? <span className="pill-brand">{total} in stock</span> : <span className="pill-bad">Out of stock</span>}
              </div>
              <ul className="divide-y divide-gray-100">
                {p.stock.map((s) => (
                  <li key={s.storeId} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span className="flex items-center gap-2"><MapPin className="size-4 text-gray-400" /><b className="font-semibold">{s.store}</b><span className="text-gray-500">{s.city}</span></span>
                    {s.qty <= 0 ? <span className="pill-bad">Out of stock</span> : s.qty <= 3 ? <span className="pill-warn">Only {s.qty} left</span> : <span className="pill-ok">In stock · pick up today</span>}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-x-6 gap-y-1 bg-gray-50 px-5 py-3 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1.5"><Truck className="size-3.5" />Free delivery & installation in Lahore</span>
                <span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5" />Same-day pickup</span>
              </div>
            </div>

            {others.length > 0 && (
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between border-b bg-yellow-50 p-4">
                  <div className="flex items-center gap-2"><ArrowLeftRight className="size-5 text-yellow-600" /><h2 className="text-lg font-semibold">Compare with other {p.category.name.toLowerCase()}</h2></div>
                </div>
                <ul className="divide-y divide-gray-100">
                  {others.map((o) => {
                    const d = o.salePrice - p.salePrice;
                    return (
                      <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                        <ProductImage sku={o.sku} image={o.image} name={o.name} className="size-12 shrink-0" imgClassName="p-1" fallbackSize="text-2xl" />
                        <div className="min-w-0 flex-1">
                          <Link href={`/p/${o.slug}`} className="line-clamp-1 text-sm font-semibold text-gray-900 hover:text-yellow-700">{o.name}</Link>
                          <div className="text-xs text-gray-500"><b className="text-gray-900 num">{rs(o.salePrice)}</b>{d !== 0 && <span className={d < 0 ? "ml-1.5 font-semibold text-green-700" : "ml-1.5 text-gray-500"}>{d < 0 ? `${rs(-d)} cheaper` : `${rs(d)} more`}</span>}</div>
                        </div>
                        <Link href={`/compare?a=${p.slug}&b=${o.slug}`} className="btn-ghost shrink-0 px-3 py-1.5 text-xs"><ArrowLeftRight className="size-3.5" />Compare</Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="card p-5 text-sm">
              <div className="flex items-start gap-3">
                <span className="icon-chip size-10"><ShieldCheck className="size-5" /></span>
                <div><b className="text-gray-900">Warranty</b><p className="mt-0.5 text-gray-600">{p.warrantyDetails || `${p.warrantyMonths} months official brand warranty.`}</p></div>
              </div>
              {p.description && <div className="mt-4 border-t border-gray-100 pt-4"><b className="text-gray-900">About this product</b><p className="mt-1 leading-relaxed text-gray-600">{p.description}</p></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
