import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeftRight, ArrowUpDown, Check, LayoutGrid, SlidersHorizontal, Store, X } from "lucide-react";
import { q } from "@store/db";
import { CATEGORY_MEDIA, Empty, Photo, cx } from "@store/ui";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Shop" };

type SP = Promise<{ category?: string; q?: string; installments?: string; sort?: string; store?: string }>;

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sort = sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "popular";
  const [cats, stores, all] = await Promise.all([
    q.listCategories(), q.activeStores(),
    q.listProducts({ category: sp.category, q: sp.q?.slice(0, 60), sort, storeId: sp.store ? Number(sp.store) : undefined }),
  ]);
  const products = sp.installments ? all.filter((p) => p.installmentEligible) : all;
  const cat = cats.find((c) => c.slug === sp.category);
  const store = stores.find((s) => String(s.id) === sp.store);
  const link = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const active = [
    sp.q && { label: `“${sp.q}”`, href: link({ q: undefined }) },
    cat && { label: cat.name, href: link({ category: undefined }) },
    store && { label: store.name, href: link({ store: undefined }) },
    sp.installments && { label: "Installments only", href: link({ installments: undefined }) },
  ].filter(Boolean) as { label: string; href: string }[];
  const item = (on: boolean) => cx("flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors", on ? "bg-yellow-50 font-semibold text-yellow-700" : "text-gray-700 hover:bg-gray-50 hover:text-yellow-700");

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
          <nav className="text-xs text-gray-500"><Link href="/" className="hover:text-yellow-600">Home</Link> <span className="mx-1">/</span> <span className="text-gray-900">{cat?.name ?? "All products"}</span></nav>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">{sp.q ? <>Results for <span className="text-gradient">“{sp.q}”</span></> : cat?.name ?? "All products"}</h1>
          <p className="mt-1 text-gray-600">{products.length} products{sp.installments ? " available on installments" : ""} · official warranty · pick up today in Lahore</p>
          {cat && products.length >= 2 && (
            <Link href={`/compare?category=${cat.slug}`} className="btn-outline mt-4 px-4 py-2"><ArrowLeftRight className="size-4" />Compare {cat.name.toLowerCase()} prices</Link>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-16 pt-8 md:px-6 lg:grid-cols-[250px_1fr]">
        <aside className="space-y-4">
          <div className="card p-3">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><SlidersHorizontal className="size-3.5" />Category</div>
            <div className="grid gap-0.5">
              <Link href={link({ category: undefined })} className={item(!sp.category)}><span className="icon-chip size-7"><LayoutGrid className="size-3.5" /></span>All products</Link>
              {cats.map((c) => (
                <Link key={c.id} href={link({ category: c.slug })} className={item(c.slug === sp.category)}>
                  <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-gray-50">
                    <Photo src={CATEGORY_MEDIA[c.slug]} alt="" fallback={c.icon} className="size-6 object-contain mix-blend-multiply" />
                  </span>{c.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="card p-3">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><Store className="size-3.5" />Available at</div>
            <div className="grid gap-0.5">
              <Link href={link({ store: undefined })} className={item(!sp.store)}>Any store</Link>
              {stores.map((s) => <Link key={s.id} href={link({ store: String(s.id) })} className={item(sp.store === String(s.id))}>{s.name}<span className="ml-auto text-xs text-gray-400">{s.city}</span></Link>)}
            </div>
          </div>
          <Link href={link({ installments: sp.installments ? undefined : "1" })}
            className={cx("card flex items-center justify-between p-4 text-sm font-semibold transition-all hover:shadow-md", sp.installments ? "border-orange-300 bg-orange-50 text-orange-700" : "text-gray-800")}>
            Installments only
            <span className={cx("grid size-5 place-items-center rounded-md border", sp.installments ? "border-orange-500 bg-orange-500 text-white" : "border-gray-300 bg-white")}>{sp.installments && <Check className="size-3.5" />}</span>
          </Link>
        </aside>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {active.map((a) => (
                <Link key={a.label} href={a.href} className="inline-flex items-center gap-1 rounded-full border border-yellow-200 bg-yellow-50 px-3 py-1 text-xs font-semibold text-yellow-700 transition hover:bg-yellow-100">{a.label}<X className="size-3" /></Link>
              ))}
              {active.length > 1 && <Link href="/shop" className="text-xs font-semibold text-gray-500 hover:text-yellow-700">Clear all</Link>}
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 text-sm shadow-sm">
              <ArrowUpDown className="mx-1.5 size-4 text-gray-400" />
              {[["popular", "Best selling"], ["price_asc", "Price ↑"], ["price_desc", "Price ↓"]].map(([k, l]) => (
                <Link key={k} href={link({ sort: k === "popular" ? undefined : k })}
                  className={cx("rounded-lg px-3 py-1.5 font-medium transition", sort === k ? "bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-sm" : "text-gray-600 hover:bg-yellow-50 hover:text-yellow-700")}>{l}</Link>
              ))}
            </div>
          </div>
          {products.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {products.map((p, i) => <ProductCard key={p.id} p={p} rank={sort === "popular" && !sp.q && !sp.category ? i : undefined} />)}
            </div>
          ) : <Empty>No products match these filters. <Link href="/shop" className="font-semibold text-yellow-700">Clear filters</Link></Empty>}
        </section>
      </div>
    </div>
  );
}
