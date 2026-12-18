import Link from "next/link";
import { ArrowLeftRight, ArrowRight, BadgeCheck, CalendarCheck, Calculator, Cpu, CreditCard, IdCard, PackageCheck, Search, ShieldCheck, Sparkles, Store, Truck } from "lucide-react";
import { q } from "@store/db";
import { rs, fromPerMonth } from "@store/core";
import { CATEGORY_MEDIA, LIFESTYLE, Photo, ProductImage } from "@store/ui";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [allCats, counts, all, parts, brandRows] = await Promise.all([
    q.listCategories(), q.categoryCounts(), q.listProducts({ sort: "popular" }),
    q.listProducts({ category: "computer-parts", sort: "popular", limit: 8 }), q.brandCounts(),
  ]);
  const cats = allCats.filter((c) => !c.parentId);
  const isParent = (id: number) => allCats.some((c) => c.parentId === id);
  const pc = allCats.find((c) => c.slug === "computer-parts");
  const pcKids = pc ? allCats.filter((c) => c.parentId === pc.id) : [];
  const pcCount = pcKids.reduce((a, k) => a + (counts.get(k.id) ?? 0), 0);
  const comparable = allCats.filter((c) => !isParent(c.id) && (counts.get(c.id) ?? 0) >= 2);
  const best = all.slice(0, 8);
  const showcase = all.filter((p) => p.installmentEligible).slice(0, 5);
  const brands = brandRows.slice(0, 28).map((b) => b.brand);
  const cheapestMonthly = Math.min(...all.filter((p) => p.installmentEligible).map((p) => fromPerMonth(p.salePrice)));

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,#fef9c3_0%,rgba(255,255,255,0)_70%)]" aria-hidden />
        <div className="pointer-events-none absolute -left-24 top-40 size-72 rounded-full bg-yellow-100/50 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-amber-100/60 blur-3xl" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-12 md:px-6 md:pt-20">
          <Reveal className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-200 bg-yellow-50 px-3 py-1 text-xs font-semibold text-yellow-700">
              <Sparkles className="size-3.5" />Winter sale · up to 20% off this week
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tighter text-gray-900 sm:text-5xl md:text-6xl lg:text-7xl">
              Take it home today. <span className="block text-gradient">Pay in easy steps.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base font-light text-gray-600 sm:text-lg md:text-xl">
              TVs, phones, ACs, appliances and computer parts from Lahore&apos;s trusted store. Only 30% down, plans from 3 to 12 months, or pay in full with card, JazzCash, Easypaisa or Raast.
            </p>
            <form action="/shop" className="group relative mt-8 w-full max-w-xl" role="search">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-yellow-600 group-hover:text-yellow-600" />
              <input name="q" type="search" placeholder="What are you looking for? Try “Samsung TV” or “inverter AC”" aria-label="Search products"
                className="w-full rounded-xl border border-gray-200 bg-white py-4 pl-12 pr-4 text-base shadow-sm outline-none transition focus:border-yellow-500 focus:ring-4 focus:ring-yellow-100 sm:py-5 sm:text-lg" />
            </form>
            <div className="mt-4 grid w-full max-w-xl gap-3 sm:grid-cols-2">
              <Link href="/shop?installments=1" className="btn-primary rounded-xl py-4 text-base">Shop on installments<ArrowRight className="size-4" /></Link>
              <Link href="/shop" className="btn-outline rounded-xl py-4 text-base">Browse everything</Link>
            </div>
          </Reveal>

          {/* Real product showcase */}
          <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {showcase.map((p, i) => (
              <Reveal key={p.id} delay={0.05 * i} className={i >= 4 ? "hidden lg:block" : ""}>
                <Link href={`/p/${p.slug}`} className="group block rounded-xl border border-gray-100 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
                  <ProductImage sku={p.sku} image={p.image} name={p.name} className="aspect-[4/3] w-full" imgClassName="p-3 transition-transform duration-500 group-hover:scale-105" eager />
                  <div className="mt-3 line-clamp-1 text-xs font-semibold text-gray-900">{p.name}</div>
                  <div className="mt-0.5 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-yellow-700 num">{rs(fromPerMonth(p.salePrice))}<span className="text-xs font-medium text-gray-500">/mo</span></span>
                    <span className="text-[11px] text-gray-400 num">{rs(p.salePrice)}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why us */}
      <section className="border-y border-gray-100 bg-gray-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-8 md:grid-cols-4 md:px-6">
          {([
            [CalendarCheck, "30% down, 3–12 months", `Plans from ${rs(cheapestMonthly)}/mo`],
            [Store, "3 stores in Lahore", "Check stock, pick up today"],
            [BadgeCheck, "FBR-verified invoice", "QR on every receipt"],
            [ShieldCheck, "Official warranty", "Year of make on every item"],
          ] as const).map(([Icon, t, d]) => (
            <div key={t} className="flex items-center gap-3">
              <span className="icon-chip size-11"><Icon className="size-5" /></span>
              <div><b className="block text-sm text-gray-900">{t}</b><span className="text-xs text-gray-500">{d}</span></div>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 md:px-6">
        {/* Categories */}
        <section className="py-14 md:py-20">
          <div className="mb-8 space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl md:text-4xl">Shop by category</h2>
            <p className="mx-auto max-w-2xl text-base font-light text-gray-600 sm:text-lg">Everything for your home, with official brand warranty and free delivery in Lahore.</p>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
            {cats.map((c, i) => (
              <Reveal key={c.id} delay={i * 0.03}>
                <Link href={`/shop?category=${c.slug}`} className="group flex h-full flex-col items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 text-center shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-yellow-200 hover:shadow-md">
                  <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-full bg-yellow-50 p-3 transition-colors group-hover:bg-yellow-100">
                    <Photo src={CATEGORY_MEDIA[c.slug]} alt="" fallback={<span className="text-4xl">{c.icon}</span>}
                      className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-110" />
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900">{c.name}</h3>
                  {isParent(c.id) && <span className="-mt-2 rounded-full bg-gradient-to-r from-yellow-500 to-yellow-600 px-2 text-[10px] font-bold leading-4 text-white">New</span>}
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Compare prices */}
        <section className="mb-16 grid items-center gap-6 rounded-2xl border border-yellow-100 bg-gradient-to-br from-yellow-50 via-white to-amber-50 p-6 shadow-sm md:grid-cols-[1fr_1.2fr] md:p-10">
          <div>
            <span className="icon-chip size-12"><ArrowLeftRight className="size-6" /></span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Not sure which one? <span className="text-gradient">Compare prices.</span></h2>
            <p className="mt-2 text-gray-600">Put two fans, two washing machines or two graphics cards side by side: cash price, monthly installment, warranty, stock and specs.</p>
            <Link href="/compare" className="btn-primary mt-5 px-6 py-3">Start comparing<ArrowRight className="size-4" /></Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {comparable.map((c) => (
              <Link key={c.id} href={`/compare?category=${c.slug}`} className="inline-flex items-center gap-2 rounded-full border border-gray-100 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm transition hover:border-yellow-300 hover:text-yellow-700">
                <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-yellow-50"><Photo src={CATEGORY_MEDIA[c.slug]} alt="" fallback={c.icon} className="size-6 object-contain mix-blend-multiply" /></span>
                {c.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Best sellers */}
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Best sellers this season</h2>
              <p className="text-sm text-gray-500">Ranked by units sold in our stores over the last 90 days</p>
            </div>
            <Link href="/shop" className="inline-flex items-center gap-1 rounded-md bg-yellow-50 px-3 py-2 text-sm font-semibold text-yellow-700 transition-colors hover:bg-yellow-100">See all products<ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {best.map((p, i) => <Reveal key={p.id} delay={i * 0.04} className="h-full"><ProductCard p={p} rank={i} /></Reveal>)}
          </div>
        </section>

        {/* Computer parts */}
        {pc && parts.length > 0 && (
          <section className="mt-16">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-200 bg-yellow-50 px-3 py-1 text-xs font-semibold text-yellow-700"><Cpu className="size-3.5" />New: {pcCount.toLocaleString("en-PK")} computer parts</span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Build or upgrade your PC</h2>
                <p className="text-sm text-gray-500">Processors, graphics cards, RAM, SSDs and more, with local warranty. Compare two parts before you buy.</p>
              </div>
              <Link href={`/shop?category=${pc.slug}`} className="inline-flex items-center gap-1 rounded-md bg-yellow-50 px-3 py-2 text-sm font-semibold text-yellow-700 transition-colors hover:bg-yellow-100">All computer parts<ArrowRight className="size-4" /></Link>
            </div>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {pcKids.map((k, i) => (
                <Reveal key={k.id} delay={i * 0.03}>
                  <Link href={`/shop?category=${k.slug}`} className="group flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-yellow-200 hover:shadow-md">
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-gray-50">
                      <Photo src={CATEGORY_MEDIA[k.slug]} alt="" fallback={<span className="text-2xl">{k.icon}</span>} className="size-11 object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-110" />
                    </span>
                    <span className="min-w-0"><b className="block truncate text-sm text-gray-900">{k.name}</b><span className="text-xs text-gray-500">{counts.get(k.id) ?? 0} products</span></span>
                  </Link>
                </Reveal>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {parts.map((p, i) => <Reveal key={p.id} delay={i * 0.04} className="h-full"><ProductCard p={p} /></Reveal>)}
            </div>
          </section>
        )}

        {/* Lifestyle banners */}
        <section className="mt-16 grid gap-5 md:grid-cols-2">
          {([
            [LIFESTYLE.livingRoom, "Home entertainment", "Big-screen TVs and soundbars", "/shop?category=televisions", "bg-[#dfe7df]"],
            [LIFESTYLE.kitchen, "Smarter kitchen", "Air fryers, microwaves and blenders", "/shop?category=kitchen", "bg-[#efe9e1]"],
          ] as const).map(([img, t, d, href, bg]) => (
            <Reveal key={t}>
              <Link href={href} className={`group relative block h-64 overflow-hidden rounded-2xl ${bg} shadow-sm transition-all duration-300 hover:shadow-lg md:h-72`}>
                <Photo src={img} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
                <div className="relative flex h-full flex-col justify-end p-6 text-white md:p-8">
                  <span className="w-fit rounded-full bg-yellow-500 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">On installments</span>
                  <h3 className="mt-3 text-2xl font-extrabold tracking-tight md:text-3xl">{t}</h3>
                  <p className="text-sm text-white/85">{d}</p>
                  <span className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition group-hover:bg-yellow-50">Shop now<ArrowRight className="size-4" /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </section>
      </div>

      {/* How installments work */}
      <section className="mt-20 bg-gray-50 py-14 md:py-20">
        <div className="mx-auto max-w-5xl px-4 md:px-6">
          <div className="mb-10 space-y-2 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl md:text-4xl">How easy installments work</h2>
            <p className="mx-auto max-w-2xl text-base font-light text-gray-600 sm:text-lg">No bank, no credit card. Just your CNIC and one guarantor.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {([
              [Calculator, "1. Build your plan", "On any product page, slide the down payment (from 30%) and pick 3, 6, 9 or 12 months."],
              [IdCard, "2. Add CNIC + guarantor", "Fill in your CNIC and one guarantor at checkout. Pay the down payment online or in store."],
              [Truck, "3. Take it home", "Pick up today or get free delivery in Lahore. Pay each month online from My installments."],
            ] as const).map(([Icon, t, d]) => (
              <div key={t} className="flex flex-col items-center space-y-3 rounded-xl border border-gray-100 bg-white p-6 text-center shadow-sm transition-all duration-300 hover:shadow-md">
                <span className="icon-chip size-14"><Icon className="size-7" /></span>
                <h3 className="text-base font-semibold text-gray-900">{t}</h3>
                <p className="text-sm text-gray-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 md:px-6">
        {/* Brands */}
        <section className="py-14">
          <p className="text-center text-xs font-semibold uppercase tracking-[.2em] text-gray-400">Official brands we sell</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {brands.map((b) => (
              <Link key={b} href={`/shop?q=${encodeURIComponent(b)}`} className="text-xl font-extrabold tracking-tight text-gray-300 transition-colors hover:text-yellow-600 md:text-2xl">{b}</Link>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="relative mb-20 overflow-hidden rounded-2xl bg-gradient-to-r from-yellow-500 to-yellow-600 px-6 py-10 text-white shadow-lg md:px-12 md:py-14">
          <div className="pointer-events-none absolute -right-10 -top-10 size-56 rounded-full bg-white/10" aria-hidden />
          <div className="pointer-events-none absolute -bottom-16 right-40 size-40 rounded-full bg-white/10" aria-hidden />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Already on a plan? Pay online in a minute.</h2>
              <p className="mt-1 text-yellow-50">See every due date, pay with JazzCash, Easypaisa, Raast or card, and get an FBR receipt.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/account" className="btn rounded-xl bg-white px-6 py-3 text-yellow-700 shadow-md hover:bg-yellow-50"><CreditCard className="size-4" />Pay my installment</Link>
              <Link href="/shop" className="btn rounded-xl border border-white/60 px-6 py-3 text-white hover:bg-white/10"><PackageCheck className="size-4" />Keep shopping</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
