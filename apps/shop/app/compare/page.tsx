import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeftRight, BadgeCheck, CalendarCheck, Check, ChevronRight, CreditCard, Crown, ShieldCheck, Store } from "lucide-react";
import { q } from "@store/db";
import { rs, quotePlan, minDownPayment } from "@store/core";
import { CATEGORY_MEDIA, Photo, ProductImage, cx } from "@store/ui";
import { AddToCart } from "@/components/add-to-cart";
import { ComparePicker } from "./picker";

export const metadata: Metadata = { title: "Compare prices" };
export const dynamic = "force-dynamic";

type SP = Promise<{ a?: string; b?: string; category?: string }>;
type Full = NonNullable<Awaited<ReturnType<typeof q.productBySlug>>>;

const plan = (price: number, months: number) => quotePlan({ cashPrice: price, downPayment: minDownPayment(price), months });

export default async function ComparePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [cats, byId, A, B] = await Promise.all([
    q.listCategories(), q.categoryCounts(),
    sp.a ? q.productBySlug(sp.a) : null, sp.b ? q.productBySlug(sp.b) : null,
  ]);
  const isParent = (id: number) => cats.some((c) => c.parentId === id);
  const picked = cats.find((c) => c.slug === (A?.category.slug ?? B?.category.slug ?? sp.category));
  // Products are compared within one leaf category. "Computer parts" itself only offers its subcategories.
  const group = picked && isParent(picked.id) ? picked : undefined;
  const category = group ? undefined : picked?.slug;
  const cat = group ? undefined : picked;
  const options = category
    ? (await q.listProducts({ category, sort: "price_asc", limit: 5000 })).map((p) => ({ slug: p.slug, name: p.name, price: p.salePrice }))
    : [];
  const mismatch = A && B && A.category.id !== B.category.id;
  const counts = new Map(cats.map((c) => [c.slug, byId.get(c.id) ?? 0]));
  const comparable = cats.filter((c) => !isParent(c.id) && (counts.get(c.slug) ?? 0) >= 2 && (!group || c.parentId === group.id));
  const pills = cats.filter((c) => !isParent(c.id) && (counts.get(c.slug) ?? 0) >= 2);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
          <nav className="flex items-center gap-1 text-xs text-gray-500"><Link href="/" className="hover:text-yellow-600">Home</Link><ChevronRight className="size-3" /><span className="text-gray-900">Compare prices</span></nav>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-tight text-gray-900">
            <span className="icon-chip size-11"><ArrowLeftRight className="size-5" /></span>
            {A && B && !mismatch ? <span>Compare <span className="text-gradient">{cat?.name.toLowerCase()}</span></span> : "Compare prices"}
          </h1>
          <p className="mt-1 text-gray-600">Put two products of the same kind side by side: cash price, monthly installment, warranty, stock and specs.</p>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {pills.map((c) => (
              <Link key={c.id} href={`/compare?category=${c.slug}`}
                className={cx("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition", c.slug === category ? "bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-sm" : "bg-gray-50 text-gray-700 ring-1 ring-gray-100 hover:bg-yellow-50 hover:text-yellow-700")}>
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 md:px-6">
        {!category ? (
          <>
            <h2 className="text-xl font-bold text-gray-900">{group ? `Which ${group.name.toLowerCase()} would you like to compare?` : "What would you like to compare?"}</h2>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {comparable.map((c) => (
                <Link key={c.id} href={`/compare?category=${c.slug}`} className="group flex flex-col items-center gap-3 rounded-xl border border-gray-100 bg-white p-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-yellow-200 hover:shadow-md">
                  <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-full bg-yellow-50 p-4">
                    <Photo src={CATEGORY_MEDIA[c.slug]} alt="" fallback={<span className="text-4xl">{c.icon}</span>} className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-110" />
                  </div>
                  <div><b className="block text-sm text-gray-900">{c.name}</b><span className="text-xs text-gray-500">{counts.get(c.slug)} products</span></div>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="card p-5">
              <ComparePicker options={options} a={A?.category.slug === category ? A?.slug : undefined} b={B?.category.slug === category ? B?.slug : undefined} category={category} />
              {mismatch && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  {A.category.name} and {B.category.name.toLowerCase()} can&apos;t be compared. Pick two {A.category.name.toLowerCase()} above.
                </p>
              )}
            </div>
            {A && B && !mismatch ? <Comparison a={A} b={B} /> : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {[A?.category.slug === category ? A : null, B?.category.slug === category ? B : null].map((p, i) => p ? <MiniCard key={i} p={p} /> : (
                  <div key={i} className="grid min-h-56 place-items-center rounded-xl border-2 border-dashed border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
                    <div><ArrowLeftRight className="mx-auto mb-2 size-6 text-gray-300" />Choose the {i === 0 ? "first" : "second"} {cat?.name.toLowerCase().replace(/s$/, "") ?? "product"} above</div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function MiniCard({ p }: { p: Full }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <ProductImage sku={p.sku} image={p.image} name={p.name} className="size-24 shrink-0" imgClassName="p-2" />
      <div><div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{p.brand}</div><b className="text-gray-900">{p.name}</b><div className="mt-1 text-lg font-extrabold num">{rs(p.salePrice)}</div></div>
    </div>
  );
}

function Comparison({ a, b }: { a: Full; b: Full }) {
  const items = [a, b];
  const cheaper = a.salePrice === b.salePrice ? -1 : a.salePrice < b.salePrice ? 0 : 1;
  const diff = Math.abs(a.salePrice - b.salePrice);
  const pct = Math.round((diff / Math.max(a.salePrice, b.salePrice)) * 100);
  const plans = items.map((p) => p.installmentEligible ? { m12: plan(p.salePrice, 12), m6: plan(p.salePrice, 6) } : null);
  const stock = items.map((p) => p.stock.reduce((s, r) => s + r.qty, 0));
  const better = (x: number, y: number, lowerIsBetter = true) => x === y ? [false, false] : lowerIsBetter ? [x < y, y < x] : [x > y, y > x];
  const specKeys = [...new Set(items.flatMap((p) => Object.keys(p.specs ?? {})))];
  const monthlyWin = plans[0] && plans[1] ? better(plans[0].m12.monthly, plans[1].m12.monthly) : [false, false];
  const warrantyWin = better(a.warrantyMonths, b.warrantyMonths, false);
  const stockWin = better(stock[0], stock[1], false);

  const anyPlan = plans.some(Boolean);
  const rows: { label: string; icon?: React.ReactNode; cells: React.ReactNode[]; win?: boolean[]; plan?: boolean }[] = [
    { label: "Cash price", icon: <CreditCard className="size-4" />, cells: items.map((p) => <span key={p.id} className="text-lg font-extrabold num">{rs(p.salePrice)}</span>), win: cheaper === -1 ? [false, false] : [cheaper === 0, cheaper === 1] },
    { plan: true, label: "Monthly (12 months)", icon: <CalendarCheck className="size-4" />, cells: plans.map((pl, i) => pl ? <span key={i} className="font-bold text-orange-600 num">{rs(pl.m12.monthly)}/mo</span> : <span key={i} className="text-gray-400">Pay in full only</span>), win: monthlyWin },
    { plan: true, label: "Monthly (6 months)", cells: plans.map((pl, i) => pl ? <span key={i} className="num">{rs(pl.m6.monthly)}/mo</span> : <span key={i} className="text-gray-400">—</span>) },
    { plan: true, label: "30% down payment", cells: plans.map((pl, i) => pl ? <span key={i} className="num">{rs(pl.m12.downPayment)}</span> : <span key={i} className="text-gray-400">—</span>) },
    { plan: true, label: "Total on 12 months", cells: plans.map((pl, i) => pl ? <span key={i} className="num">{rs(pl.m12.totalPayable)}</span> : <span key={i} className="text-gray-400">—</span>) },
    { label: "Warranty", icon: <ShieldCheck className="size-4" />, cells: items.map((p) => <span key={p.id}><b>{p.warrantyMonths} months</b><span className="block text-xs text-gray-500">{p.warrantyDetails}</span></span>), win: warrantyWin },
    { label: "In stock", icon: <Store className="size-4" />, cells: items.map((p, i) => <span key={p.id}><b className={stock[i] > 0 ? "text-green-700" : "text-red-700"}>{stock[i] > 0 ? `${stock[i]} units` : "Out of stock"}</b><span className="block text-xs text-gray-500">{p.stock.filter((s) => s.qty > 0).map((s) => s.store).join(" · ") || "No store has it"}</span></span>), win: stockWin },
    { label: "Brand", cells: items.map((p) => <span key={p.id} className="font-medium">{p.brand}</span>) },
    ...specKeys.map((k) => ({ label: k, cells: items.map((p) => <span key={p.id}>{p.specs?.[k] ?? <span className="text-gray-400">—</span>}</span>) })),
  ];

  return (
    <div className="mt-6 space-y-6">
      {/* Verdict */}
      <div className={cx("flex flex-col gap-2 rounded-xl p-5 sm:flex-row sm:items-center", cheaper === -1 ? "bg-white ring-1 ring-gray-100" : "bg-gradient-to-r from-yellow-500 to-yellow-600 text-white shadow-md")}>
        <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", cheaper === -1 ? "bg-yellow-50 text-yellow-600" : "bg-white/20")}><Crown className="size-5" /></span>
        {cheaper === -1
          ? <p className="text-sm text-gray-700"><b>Same price.</b> Both cost {rs(a.salePrice)}; compare warranty, stock and specs below.</p>
          : <p className="text-sm sm:text-base"><b>{items[cheaper].name}</b> is <b>{rs(diff)} cheaper</b> ({pct}% less) than {items[1 - cheaper].name}
            {plans[0] && plans[1] && <> · about <b>{rs(Math.abs(plans[0].m12.monthly - plans[1].m12.monthly))}/mo</b> less on a 12-month plan</>}.</p>}
      </div>

      {/* Product headers */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {items.map((p, i) => (
          <div key={p.id} className={cx("card relative flex flex-col overflow-hidden", cheaper === i && "ring-2 ring-yellow-500")}>
            {cheaper === i && <span className="pill-brand absolute right-3 top-3 z-10 shadow-sm"><BadgeCheck className="size-3" />Best price</span>}
            <div className="p-3 pb-0"><ProductImage sku={p.sku} image={p.image} name={p.name} className="aspect-[4/3] w-full" imgClassName="p-4 sm:p-6" eager /></div>
            <div className="flex flex-1 flex-col p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{p.brand}</div>
              <Link href={`/p/${p.slug}`} className="line-clamp-2 text-sm font-semibold text-gray-900 hover:text-yellow-700 sm:text-base">{p.name}</Link>
              <div className="mt-2 text-2xl font-extrabold tracking-tight num">{rs(p.salePrice)}</div>
              {plans[i] ? <div className="text-xs text-gray-500">or <b className="text-orange-600">{rs(plans[i]!.m12.monthly)}/mo</b> × 12 after 30% down</div> : <div className="text-xs text-gray-500">Pay in full only</div>}
              <div className="mt-auto grid gap-2 pt-4">
                <AddToCart productId={p.id} disabled={stock[i] <= 0} className="btn-primary w-full py-2" />
                {plans[i] && stock[i] > 0 && <Link href={`/checkout?buy=${p.id}&mode=installment`} className="btn-ghost w-full py-2 text-xs sm:text-sm">Buy on installments</Link>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Side-by-side table */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b bg-yellow-50 p-4"><ArrowLeftRight className="size-5 text-yellow-600" /><h2 className="text-lg font-semibold">Side by side</h2></div>
        <div className="divide-y divide-gray-100">
          {rows.filter((r) => anyPlan || !r.plan).map((r) => (
            <div key={r.label} className="grid grid-cols-2 gap-x-3 px-4 py-3 text-sm sm:grid-cols-[200px_1fr_1fr] sm:gap-x-5 sm:px-5">
              <div className="col-span-2 mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500 sm:col-span-1 sm:mb-0 sm:text-sm sm:normal-case sm:tracking-normal">{r.icon}{r.label}</div>
              {r.cells.map((c, i) => (
                <div key={i} className={cx("flex items-start gap-2 rounded-lg px-2 py-1", r.win?.[i] && "bg-green-50")}>
                  <div className="min-w-0 flex-1 text-gray-900">{c}</div>
                  {r.win?.[i] && <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-green-600 text-white" title="Better"><Check className="size-3" strokeWidth={3} /></span>}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="border-t border-gray-100 bg-gray-50 px-5 py-3 text-xs text-gray-500">{anyPlan ? "Monthly amounts use the smallest down payment (30%) and include the store's service charge. " : "These items are sold for full payment only. "}Prices include sales tax.</p>
      </div>
    </div>
  );
}
