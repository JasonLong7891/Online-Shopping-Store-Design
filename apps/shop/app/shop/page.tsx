import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeftRight, ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, SlidersHorizontal, Store, Tag, Wallet, X } from "lucide-react";
import { q } from "@store/db";
import { CATEGORY_MEDIA, Empty, Photo, cx } from "@store/ui";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Shop" };

const PER_PAGE = 24;
const PRICES: [label: string, min?: number, max?: number][] = [
  ["Under Rs 10,000", undefined, 9999], ["Rs 10,000 – 25,000", 10000, 25000], ["Rs 25,000 – 50,000", 25000, 50000],
  ["Rs 50,000 – 100,000", 50000, 100000], ["Rs 100,000 – 200,000", 100000, 200000], ["Over Rs 200,000", 200000, undefined],
];

type SP = Promise<{ category?: string; q?: string; installments?: string; sort?: string; store?: string; brand?: string; page?: string; min?: string; max?: string }>;

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sort = sp.sort === "price_asc" || sp.sort === "price_desc" || sp.sort === "newest" ? sp.sort : "popular";
  const brands = sp.brand ? sp.brand.split(",").map((b) => b.trim()).filter(Boolean).slice(0, 20) : [];
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const filter = {
    category: sp.category, q: sp.q?.slice(0, 60), brands, installmentsOnly: !!sp.installments,
    minPrice: Number(sp.min) || undefined, maxPrice: Number(sp.max) || undefined,
  };
  const [cats, counts, stores, products, total, brandList] = await Promise.all([
    q.listCategories(), q.categoryCounts(), q.activeStores(),
    q.listProducts({ ...filter, sort, storeId: sp.store ? Number(sp.store) : undefined, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    q.countProducts(filter), q.brandCounts(filter),
  ]);
  const cat = cats.find((c) => c.slug === sp.category);
  const parent = cat?.parentId ? cats.find((c) => c.id === cat.parentId) : undefined;
  const kids = (id: number) => cats.filter((c) => c.parentId === id);
  const openParent = cat && !cat.parentId && kids(cat.id).length ? cat : parent;
  const countOf = (id: number) => (counts.get(id) ?? 0) + kids(id).reduce((a, k) => a + (counts.get(k.id) ?? 0), 0);
  const store = stores.find((s) => String(s.id) === sp.store);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const priceLabel = PRICES.find(([, mn, mx]) => String(mn ?? "") === (sp.min ?? "") && String(mx ?? "") === (sp.max ?? ""))?.[0];

  const link = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const next: Record<string, string | undefined> = { ...sp, ...patch };
    if (!("page" in patch)) next.page = undefined; // any new filter starts again at page 1
    for (const [k, v] of Object.entries(next)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const toggleBrand = (b: string) => {
    const set = new Set(brands);
    if (set.has(b)) set.delete(b); else set.add(b);
    return link({ brand: [...set].join(",") || undefined });
  };
  const active = [
    sp.q && { label: `“${sp.q}”`, href: link({ q: undefined }) },
    cat && { label: cat.name, href: link({ category: undefined, brand: undefined }) },
    ...brands.map((b) => ({ label: b, href: toggleBrand(b) })),
    (sp.min || sp.max) && { label: priceLabel ?? "Price range", href: link({ min: undefined, max: undefined }) },
    store && { label: store.name, href: link({ store: undefined }) },
    sp.installments && { label: "Installments only", href: link({ installments: undefined }) },
  ].filter(Boolean) as { label: string; href: string }[];
  const item = (on: boolean) => cx("flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors", on ? "bg-yellow-50 font-semibold text-yellow-700" : "text-gray-700 hover:bg-gray-50 hover:text-yellow-700");
  const catIcon = (c: { slug: string; icon: string }, size = "size-7") => (
    <span className={cx("grid shrink-0 place-items-center overflow-hidden rounded-full bg-gray-50", size)}>
      <Photo src={CATEGORY_MEDIA[c.slug]} alt="" fallback={c.icon} className="size-[85%] object-contain mix-blend-multiply" />
    </span>
  );
  const shownBrands = brandList.slice(0, 12), moreBrands = brandList.slice(12);
  const brandLink = (b: { brand: string; n: number }) => {
    const on = brands.includes(b.brand);
    return (
      <Link key={b.brand} href={toggleBrand(b.brand)} className={item(on)}>
        <span className={cx("grid size-4 shrink-0 place-items-center rounded border", on ? "border-yellow-600 bg-yellow-500 text-white" : "border-gray-300 bg-white")}>{on && <Check className="size-3" />}</span>
        <span className="truncate">{b.brand}</span><span className="ml-auto text-xs text-gray-400">{b.n}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
          <nav className="text-xs text-gray-500">
            <Link href="/" className="hover:text-yellow-600">Home</Link> <span className="mx-1">/</span>{" "}
            {parent && <><Link href={`/shop?category=${parent.slug}`} className="hover:text-yellow-600">{parent.name}</Link> <span className="mx-1">/</span>{" "}</>}
            <span className="text-gray-900">{cat?.name ?? "All products"}</span>
          </nav>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">{sp.q ? <>Results for <span className="text-gradient">“{sp.q}”</span></> : cat?.name ?? "All products"}</h1>
          <p className="mt-1 text-gray-600">{total.toLocaleString("en-PK")} products{sp.installments ? " available on installments" : ""} · official warranty · pick up today in Lahore</p>
          {cat && !kids(cat.id).length && countOf(cat.id) >= 2 && (
            <Link href={`/compare?category=${cat.slug}`} className="btn-outline mt-4 px-4 py-2"><ArrowLeftRight className="size-4" />Compare prices: {cat.name}</Link>
          )}
          {openParent && (
            <div className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {kids(openParent.id).map((k) => (
                <Link key={k.id} href={`/shop?category=${k.slug}`}
                  className={cx("flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-sm transition", k.slug === sp.category ? "border-yellow-300 bg-yellow-50 font-semibold text-yellow-800" : "border-gray-200 bg-white text-gray-700 hover:border-yellow-200 hover:bg-yellow-50/60")}>
                  {catIcon(k, "size-9")}<span><span className="block whitespace-nowrap">{k.name}</span><span className="text-xs text-gray-400">{counts.get(k.id) ?? 0} products</span></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-16 pt-8 md:px-6 lg:grid-cols-[260px_1fr]">
        {/* On phones the filters fold away so products come first */}
        <details className="group card lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold text-gray-900">
            <span className="inline-flex items-center gap-2"><SlidersHorizontal className="size-4 text-yellow-600" />Filters and categories{active.length > 0 && <span className="pill-brand">{active.length}</span>}</span>
            <ChevronDown className="size-4 text-gray-400 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-4 border-t border-gray-100 p-3">
          <div className="card p-3">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><SlidersHorizontal className="size-3.5" />Category</div>
            <div className="grid gap-0.5">
              <Link href={link({ category: undefined, brand: undefined })} className={item(!sp.category)}><span className="icon-chip size-7"><LayoutGrid className="size-3.5" /></span>All products</Link>
              {cats.filter((c) => !c.parentId).map((c) => {
                const sub = kids(c.id);
                const open = openParent?.id === c.id;
                return (
                  <div key={c.id}>
                    <Link href={link({ category: c.slug, brand: undefined })} className={item(c.slug === sp.category)}>
                      {catIcon(c)}<span className="truncate">{c.name}</span>
                      {sub.length > 0 && <ChevronDown className={cx("ml-auto size-3.5 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} />}
                      {!sub.length && <span className="ml-auto text-xs text-gray-400">{countOf(c.id)}</span>}
                    </Link>
                    {open && (
                      <div className="mb-1 ml-5 grid gap-0.5 border-l border-gray-100 pl-2">
                        {sub.map((k) => (
                          <Link key={k.id} href={link({ category: k.slug, brand: undefined })} className={cx(item(k.slug === sp.category), "py-1.5")}>
                            <span className="truncate">{k.name}</span><span className="ml-auto text-xs text-gray-400">{counts.get(k.id) ?? 0}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {brandList.length > 1 && (
            <div className="card p-3">
              <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><Tag className="size-3.5" />Brand</div>
              <div className="grid gap-0.5">
                {shownBrands.map(brandLink)}
                {moreBrands.length > 0 && (
                  <details className="group" open={moreBrands.some((b) => brands.includes(b.brand))}>
                    <summary className="cursor-pointer list-none px-2.5 py-2 text-sm font-semibold text-yellow-700 hover:text-yellow-800">
                      <span className="group-open:hidden">+ {moreBrands.length} more brands</span><span className="hidden group-open:inline">Fewer brands</span>
                    </summary>
                    <div className="grid gap-0.5">{moreBrands.map(brandLink)}</div>
                  </details>
                )}
              </div>
            </div>
          )}

          <div className="card p-3">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><Wallet className="size-3.5" />Price</div>
            <div className="grid gap-0.5">
              <Link href={link({ min: undefined, max: undefined })} className={item(!sp.min && !sp.max)}>Any price</Link>
              {PRICES.map(([label, mn, mx]) => (
                <Link key={label} href={link({ min: mn ? String(mn) : undefined, max: mx ? String(mx) : undefined })} className={item(priceLabel === label)}>{label}</Link>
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
          </div>
        </details>
        <aside className="hidden space-y-4 lg:block">
          <div className="card p-3">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><SlidersHorizontal className="size-3.5" />Category</div>
            <div className="grid gap-0.5">
              <Link href={link({ category: undefined, brand: undefined })} className={item(!sp.category)}><span className="icon-chip size-7"><LayoutGrid className="size-3.5" /></span>All products</Link>
              {cats.filter((c) => !c.parentId).map((c) => {
                const sub = kids(c.id);
                const open = openParent?.id === c.id;
                return (
                  <div key={c.id}>
                    <Link href={link({ category: c.slug, brand: undefined })} className={item(c.slug === sp.category)}>
                      {catIcon(c)}<span className="truncate">{c.name}</span>
                      {sub.length > 0 && <ChevronDown className={cx("ml-auto size-3.5 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} />}
                      {!sub.length && <span className="ml-auto text-xs text-gray-400">{countOf(c.id)}</span>}
                    </Link>
                    {open && (
                      <div className="mb-1 ml-5 grid gap-0.5 border-l border-gray-100 pl-2">
                        {sub.map((k) => (
                          <Link key={k.id} href={link({ category: k.slug, brand: undefined })} className={cx(item(k.slug === sp.category), "py-1.5")}>
                            <span className="truncate">{k.name}</span><span className="ml-auto text-xs text-gray-400">{counts.get(k.id) ?? 0}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {brandList.length > 1 && (
            <div className="card p-3">
              <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><Tag className="size-3.5" />Brand</div>
              <div className="grid gap-0.5">
                {shownBrands.map(brandLink)}
                {moreBrands.length > 0 && (
                  <details className="group" open={moreBrands.some((b) => brands.includes(b.brand))}>
                    <summary className="cursor-pointer list-none px-2.5 py-2 text-sm font-semibold text-yellow-700 hover:text-yellow-800">
                      <span className="group-open:hidden">+ {moreBrands.length} more brands</span><span className="hidden group-open:inline">Fewer brands</span>
                    </summary>
                    <div className="grid gap-0.5">{moreBrands.map(brandLink)}</div>
                  </details>
                )}
              </div>
            </div>
          )}

          <div className="card p-3">
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500"><Wallet className="size-3.5" />Price</div>
            <div className="grid gap-0.5">
              <Link href={link({ min: undefined, max: undefined })} className={item(!sp.min && !sp.max)}>Any price</Link>
              {PRICES.map(([label, mn, mx]) => (
                <Link key={label} href={link({ min: mn ? String(mn) : undefined, max: mx ? String(mx) : undefined })} className={item(priceLabel === label)}>{label}</Link>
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
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 text-xs shadow-sm [scrollbar-width:none] sm:text-sm">
              <ArrowUpDown className="mx-1.5 size-4 text-gray-400" />
              {[["popular", "Best selling"], ["price_asc", "Price ↑"], ["price_desc", "Price ↓"], ["newest", "Newest"]].map(([k, l]) => (
                <Link key={k} href={link({ sort: k === "popular" ? undefined : k })}
                  className={cx("shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium transition sm:px-3", sort === k ? "bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-sm" : "text-gray-600 hover:bg-yellow-50 hover:text-yellow-700")}>{l}</Link>
              ))}
            </div>
          </div>
          {products.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {products.map((p, i) => <ProductCard key={p.id} p={p} rank={sort === "popular" && !sp.q && !sp.category && page === 1 && !brands.length ? i : undefined} />)}
            </div>
          ) : <Empty>No products match these filters. <Link href="/shop" className="font-semibold text-yellow-700">Clear filters</Link></Empty>}

          {pages > 1 && <Pagination page={page} pages={pages} total={total} href={(n) => link({ page: n > 1 ? String(n) : undefined })} />}
        </section>
      </div>
    </div>
  );
}

function Pagination({ page, pages, total, href }: { page: number; pages: number; total: number; href: (n: number) => string }) {
  // 1 … 4 5 [6] 7 8 … 20
  const nums = [...new Set([1, pages, page - 2, page - 1, page, page + 1, page + 2])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const btn = "grid h-10 min-w-10 place-items-center rounded-xl border px-3 text-sm font-semibold transition";
  return (
    <nav className="mt-10 flex flex-col items-center gap-3" aria-label="Pages">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {page > 1 ? <Link href={href(page - 1)} className={cx(btn, "border-gray-200 bg-white text-gray-700 hover:border-yellow-300 hover:text-yellow-700")} aria-label="Previous page"><ChevronLeft className="size-4" /></Link>
          : <span className={cx(btn, "border-gray-100 bg-white text-gray-300")}><ChevronLeft className="size-4" /></span>}
        {nums.map((n, i) => (
          <span key={n} className="contents">
            {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-gray-400">…</span>}
            {n === page ? <span className={cx(btn, "border-transparent bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-sm")} aria-current="page">{n}</span>
              : <Link href={href(n)} className={cx(btn, "border-gray-200 bg-white text-gray-700 hover:border-yellow-300 hover:text-yellow-700")}>{n}</Link>}
          </span>
        ))}
        {page < pages ? <Link href={href(page + 1)} className={cx(btn, "border-gray-200 bg-white text-gray-700 hover:border-yellow-300 hover:text-yellow-700")} aria-label="Next page"><ChevronRight className="size-4" /></Link>
          : <span className={cx(btn, "border-gray-100 bg-white text-gray-300")}><ChevronRight className="size-4" /></span>}
      </div>
      <p className="text-xs text-gray-500">Showing {((page - 1) * PER_PAGE + 1).toLocaleString("en-PK")}–{Math.min(page * PER_PAGE, total).toLocaleString("en-PK")} of {total.toLocaleString("en-PK")} products</p>
    </nav>
  );
}
