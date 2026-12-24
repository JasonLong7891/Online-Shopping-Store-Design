import Link from "next/link";
import { ArrowLeftRight, ArrowRight, BadgeCheck, CalendarCheck, ChevronDown, LayoutGrid, MapPin, Phone, Search, ShoppingCart, Store, Sun, User } from "lucide-react";
import { q } from "@store/db";
import { readCart } from "@/lib/cart";
import { currentCustomer } from "@/lib/session";
import { CATEGORY_MEDIA, Photo } from "@store/ui";
import { Logo } from "./logo";

function SearchForm({ className = "" }: { className?: string }) {
  return (
    <form action="/shop" className={`group relative w-full ${className}`} role="search">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 transition-colors group-hover:text-yellow-600 group-focus-within:text-yellow-600" />
      <input name="q" type="search" placeholder="Search TVs, phones, ACs, graphics cards…" aria-label="Search products"
        className="w-full rounded-xl border border-gray-200 bg-gray-50/60 py-2.5 pl-10 pr-24 text-sm outline-none transition focus:border-yellow-500 focus:bg-white focus:ring-4 focus:ring-yellow-100" />
      <button className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-yellow-600 hover:to-yellow-700">Search</button>
    </form>
  );
}

/** Shorter names for the category bar, so the whole bar fits on a laptop screen. */
const SHORT: Record<string, string> = { televisions: "TVs", "mobile-phones": "Phones", "air-conditioners": "ACs", refrigerators: "Fridges", "small-appliances": "Appliances" };
/** One line under a department's name in its dropdown. */
const TAGLINE: Record<string, string> = { "computer-parts": "build or upgrade your PC", solar: "panels, inverters and batteries" };
/** The solar design site (its own website on port 3002). Set SOLAR_URL when it has a domain. */
const solarUrl = () => (process.env.SOLAR_URL || "http://localhost:3002").replace(/\/$/, "");

export async function Header() {
  const [cats, counts, cart, me] = await Promise.all([q.listCategories(), q.categoryCounts(), readCart(), currentCustomer()]);
  const tops = cats.filter((c) => !c.parentId);
  const kids = (id: number) => cats.filter((c) => c.parentId === id);
  const count = cart.reduce((s, l) => s + l.qty, 0);
  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="hidden border-b border-gray-100 bg-gray-50 text-xs text-gray-600 md:block">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-2">
          <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5 text-yellow-600" />Deliver to <b className="text-gray-900">Lahore</b></span>
          <span className="inline-flex items-center gap-1.5"><Store className="size-3.5 text-yellow-600" />3 stores · pick up today</span>
          <span className="inline-flex items-center gap-1.5"><BadgeCheck className="size-3.5 text-yellow-600" />FBR-verified invoices</span>
          <span className="ml-auto inline-flex items-center gap-1.5"><Phone className="size-3.5 text-yellow-600" />Help: 0300-0000000</span>
          <span><b className="text-gray-900">EN</b> <span className="text-gray-300">|</span> <span title="Urdu version coming soon">اردو</span></span>
        </div>
      </div>
      <div className="border-b border-gray-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:gap-6 md:px-6">
          <Logo />
          <SearchForm className="hidden max-w-xl sm:block" />
          <nav className="ml-auto flex items-center gap-1 text-sm font-medium md:gap-2">
            <a href={solarUrl()} className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-gray-700 transition-colors hover:text-yellow-600 lg:inline-flex">
              <Sun className="size-4" />Solar design
            </a>
            <Link href="/compare" className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-gray-700 transition-colors hover:text-yellow-600 md:inline-flex">
              <ArrowLeftRight className="size-4" />Compare
            </Link>
            <Link href="/account" className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-gray-700 transition-colors hover:text-yellow-600 xl:inline-flex">
              <CalendarCheck className="size-4" />My installments
            </Link>
            <Link href={me ? "/account" : "/account/login"} className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-yellow-600 px-3 py-2 text-yellow-700 transition-all hover:bg-yellow-50 md:inline-flex">
              <User className="size-4" />{me ? me.name.split(" ")[0] : "Sign in"}
            </Link>
            <Link href={me ? "/account" : "/account/login"} className="grid size-9 place-items-center rounded-xl border border-yellow-600 text-yellow-700 md:hidden" aria-label={me ? "My account" : "Sign in"}><User className="size-4" /></Link>
            <Link href="/cart" className="relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-yellow-50 px-3 py-2 text-yellow-700 transition-colors hover:bg-yellow-100" aria-label={`Cart, ${count} items`}>
              <ShoppingCart className="size-4" /><span className="hidden sm:inline">Cart</span>
              {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-gradient-to-r from-yellow-500 to-yellow-600 px-1 text-[10px] font-bold leading-5 text-white shadow">{count}</span>}
            </Link>
          </nav>
        </div>
        <div className="px-4 pb-3 sm:hidden"><SearchForm /></div>
      </div>
      {/* The bar scrolls sideways on small screens; the Computer parts panel is positioned against this outer
          wrapper (not the scrolling row), so the scroll area doesn't clip it. */}
      <div className="relative border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm font-medium text-gray-700 md:px-6 [scrollbar-width:none]">
          <Link href="/shop" className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-yellow-50 px-3 py-1.5 text-yellow-700 transition-colors hover:bg-yellow-100"><LayoutGrid className="size-4" />All products</Link>
          {tops.map((c) => {
            const sub = kids(c.id);
            if (!sub.length) return <Link key={c.id} href={`/shop?category=${c.slug}`} title={c.name} className="shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors hover:text-yellow-600">{SHORT[c.slug] ?? c.name}</Link>;
            const total = sub.reduce((a, k) => a + (counts.get(k.id) ?? 0), 0);
            return (
              <div key={c.id} className="group shrink-0">
                <Link href={`/shop?category=${c.slug}`} className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 font-semibold text-gray-900 transition-colors hover:text-yellow-600 group-hover:bg-yellow-50 group-hover:text-yellow-700">
                  {c.name}<span className="rounded-full bg-gradient-to-r from-yellow-500 to-yellow-600 px-1.5 text-[10px] font-bold leading-4 text-white">New</span><ChevronDown className="size-3.5 transition-transform group-hover:rotate-180" />
                </Link>
                <div className="invisible absolute inset-x-0 top-full z-50 -mt-2 pt-2 opacity-0 transition-all duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <div className="mx-auto max-w-7xl px-4 md:px-6">
                    <div className="rounded-b-2xl border border-t-0 border-gray-100 bg-white p-5 shadow-xl shadow-gray-900/5">
                      <div className="mb-4 flex items-center justify-between">
                        <div><b className="text-gray-900">{c.name}</b><span className="ml-2 text-xs text-gray-500">{total.toLocaleString("en-PK")} products{TAGLINE[c.slug] ? ` · ${TAGLINE[c.slug]}` : ""}</span></div>
                        <div className="flex items-center gap-4">
                          {c.slug === "solar" && <a href={`${solarUrl()}/design`} className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"><Sun className="size-3.5" />Design my solar system</a>}
                          <Link href={`/shop?category=${c.slug}`} className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-700 hover:text-yellow-800">See all {c.name.toLowerCase()}<ArrowRight className="size-3.5" /></Link>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                        {sub.map((k) => (
                          <Link key={k.id} href={`/shop?category=${k.slug}`} className="flex items-center gap-3 rounded-xl border border-gray-100 p-2.5 transition hover:border-yellow-200 hover:bg-yellow-50/60">
                            <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-gray-50">
                              <Photo src={CATEGORY_MEDIA[k.slug]} alt="" fallback={k.icon} className="size-10 object-contain mix-blend-multiply" />
                            </span>
                            <span className="min-w-0"><b className="block truncate text-sm text-gray-900">{k.name}</b><span className="text-xs text-gray-500">{counts.get(k.id) ?? 0} products</span></span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <Link href="/compare" className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 font-semibold text-yellow-700 transition-colors hover:text-yellow-800 md:hidden">Compare</Link>
          <a href={solarUrl()} className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 font-semibold text-orange-600 transition-colors hover:text-orange-700 lg:hidden">Solar design</a>
          <Link href="/shop?installments=1" className="ml-auto shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 font-semibold text-orange-600 transition-colors hover:text-orange-700">Easy installments →</Link>
        </div>
      </div>
    </header>
  );
}
