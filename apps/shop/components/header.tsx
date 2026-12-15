import Link from "next/link";
import { q } from "@store/db";
import { readCart } from "@/lib/cart";
import { currentCustomer } from "@/lib/session";

export async function Header() {
  const [cats, cart, me] = await Promise.all([q.listCategories(), readCart(), currentCustomer()]);
  const count = cart.reduce((s, l) => s + l.qty, 0);
  return (
    <header className="sticky top-0 z-30">
      <div className="hidden bg-ink px-6 py-2 text-xs text-slate-300 md:flex md:gap-6 lg:px-12">
        <span>📍 Deliver to <b className="text-white">Lahore</b></span>
        <span>🏬 3 stores · pick up today</span>
        <span>✅ FBR-verified invoices</span>
        <span className="ml-auto">Help: 0300-0000000</span>
        <span><b className="text-white">EN</b> | <span title="Urdu version coming soon">اردو</span></span>
      </div>
      <div className="flex items-center gap-4 border-b border-line bg-white/95 px-4 py-3 backdrop-blur md:gap-7 md:px-6 lg:px-12">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-[11px] bg-gradient-to-br from-brand to-ok font-extrabold text-white">YS</span>
          <b className="hidden text-xl tracking-tight sm:block">YourStore</b>
        </Link>
        <form action="/shop" className="flex flex-1 overflow-hidden rounded-xl border-2 border-ink">
          <input name="q" placeholder="Search TVs, phones, ACs, fridges…" className="min-w-0 flex-1 px-4 py-2.5 text-sm outline-none" />
          <button className="bg-ink px-4 text-white" aria-label="Search">🔍</button>
        </form>
        <nav className="flex items-center gap-5 text-sm">
          <Link href={me ? "/account" : "/account/login"} className="hidden font-semibold md:block">👤 {me ? me.name.split(" ")[0] : "Sign in"}</Link>
          <Link href="/account" className="hidden font-semibold lg:block">📅 My installments</Link>
          <Link href="/cart" className="relative font-semibold">🛒<span className="hidden sm:inline"> Cart</span>
            {count > 0 && <span className="absolute -top-2 left-3 rounded-full bg-pay px-1.5 text-[10px] text-white">{count}</span>}
          </Link>
        </nav>
      </div>
      <div className="flex gap-6 overflow-x-auto border-b border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink-2 md:px-6 lg:px-12">
        <Link href="/shop" className="text-brand">☰ All</Link>
        {cats.map((c) => <Link key={c.id} href={`/shop?category=${c.slug}`} className="whitespace-nowrap hover:text-brand">{c.name}</Link>)}
        <Link href="/shop?installments=1" className="whitespace-nowrap text-pay">Easy installments</Link>
      </div>
    </header>
  );
}
