import Link from "next/link";
import type { Metadata } from "next";
import { q } from "@store/db";
import { Empty } from "@store/ui";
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
  const link = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) u.set(k, v);
    return `/shop?${u}`;
  };
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-6 lg:grid-cols-[230px_1fr]">
      <aside className="space-y-5 text-sm">
        <div className="card p-4">
          <b className="text-xs uppercase tracking-wide text-mut">Category</b>
          <div className="mt-2 grid gap-1">
            <Link href={link({ category: undefined })} className={!sp.category ? "font-bold text-brand" : "hover:text-brand"}>All products</Link>
            {cats.map((c) => <Link key={c.id} href={link({ category: c.slug })} className={c.slug === sp.category ? "font-bold text-brand" : "hover:text-brand"}>{c.icon} {c.name}</Link>)}
          </div>
        </div>
        <div className="card p-4">
          <b className="text-xs uppercase tracking-wide text-mut">Available at</b>
          <div className="mt-2 grid gap-1">
            <Link href={link({ store: undefined })} className={!sp.store ? "font-bold text-brand" : ""}>Any store</Link>
            {stores.map((s) => <Link key={s.id} href={link({ store: String(s.id) })} className={sp.store === String(s.id) ? "font-bold text-brand" : "hover:text-brand"}>{s.name}</Link>)}
          </div>
        </div>
        <Link href={link({ installments: sp.installments ? undefined : "1" })} className={`card flex items-center justify-between p-4 font-semibold ${sp.installments ? "border-pay text-pay" : ""}`}>
          Installments only <span>{sp.installments ? "✓" : "○"}</span>
        </Link>
      </aside>
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{sp.q ? `Results for “${sp.q}”` : cat?.name ?? "All products"}</h1>
            <p className="text-sm text-mut">{products.length} products{sp.installments ? " on installments" : ""}</p>
          </div>
          <div className="flex gap-2 text-sm">
            {[["popular", "Best selling"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"]].map(([k, l]) => (
              <Link key={k} href={link({ sort: k === "popular" ? undefined : k })} className={sort === k ? "btn-dark py-1.5" : "btn-ghost py-1.5"}>{l}</Link>
            ))}
          </div>
        </div>
        {products.length ? (
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {products.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
          </div>
        ) : <div className="mt-6"><Empty>No products match. <Link href="/shop" className="font-semibold text-brand">Clear filters</Link></Empty></div>}
      </section>
    </div>
  );
}
