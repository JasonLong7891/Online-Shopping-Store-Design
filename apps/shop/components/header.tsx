import Link from "next/link";
import { ArrowLeftRight, BadgeCheck, CalendarCheck, LayoutGrid, MapPin, Phone, Search, ShoppingCart, Store, User } from "lucide-react";
import { q } from "@store/db";
import { readCart } from "@/lib/cart";
import { currentCustomer } from "@/lib/session";
import { Logo } from "./logo";

function SearchForm({ className = "" }: { className?: string }) {
  return (
    <form action="/shop" className={`group relative w-full ${className}`} role="search">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 transition-colors group-hover:text-yellow-600 group-focus-within:text-yellow-600" />
      <input name="q" type="search" placeholder="Search TVs, phones, ACs, fridges…" aria-label="Search products"
        className="w-full rounded-xl border border-gray-200 bg-gray-50/60 py-2.5 pl-10 pr-24 text-sm outline-none transition focus:border-yellow-500 focus:bg-white focus:ring-4 focus:ring-yellow-100" />
      <button className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-yellow-600 hover:to-yellow-700">Search</button>
    </form>
  );
}

export async function Header() {
  const [cats, cart, me] = await Promise.all([q.listCategories(), readCart(), currentCustomer()]);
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
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 text-sm font-medium text-gray-700 md:px-6 [scrollbar-width:none]">
          <Link href="/shop" className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-yellow-50 px-3 py-1.5 text-yellow-700 transition-colors hover:bg-yellow-100"><LayoutGrid className="size-4" />All products</Link>
          {cats.map((c) => <Link key={c.id} href={`/shop?category=${c.slug}`} className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 transition-colors hover:text-yellow-600">{c.name}</Link>)}
          <Link href="/compare" className="shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 font-semibold text-yellow-700 transition-colors hover:text-yellow-800 md:hidden">Compare</Link>
          <Link href="/shop?installments=1" className="ml-auto shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 font-semibold text-orange-600 transition-colors hover:text-orange-700">Easy installments →</Link>
        </div>
      </div>
    </header>
  );
}
