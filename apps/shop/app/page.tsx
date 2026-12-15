import Link from "next/link";
import { q } from "@store/db";
import { rs } from "@store/core";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [cats, best] = await Promise.all([q.listCategories(), q.listProducts({ sort: "popular", limit: 8 })]);
  const hero = best[0];
  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6">
      <section className="mt-6 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Reveal className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0f2a52] via-[#173f7a] to-brand p-8 text-white md:p-11">
          <span className="pill bg-white/15 text-white">⚡ Winter sale · up to 20% off</span>
          <h1 className="mt-4 max-w-lg text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">Take it home today. Pay in easy monthly steps.</h1>
          <p className="mt-3 max-w-md text-blue-100">Only 30% down, plans from 3 to 12 months, CNIC + one guarantor. Or pay in full with card, JazzCash, Easypaisa or Raast.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/shop?installments=1" className="btn-pay px-6 py-3">Shop on installments</Link>
            <Link href="/shop" className="btn bg-white/15 px-6 py-3 text-white hover:bg-white/25">Browse everything</Link>
          </div>
          <div className="pointer-events-none absolute -right-6 bottom-0 hidden text-[180px] leading-none opacity-90 md:block">{hero?.image ?? "📺"}</div>
        </Reveal>
        <div className="grid gap-5">
          <Reveal delay={0.05} className="card flex items-center gap-4 p-6">
            <div className="text-5xl">🧮</div>
            <div><b>See your monthly price</b><p className="text-sm text-mut">Every product page has a live plan builder. Slide the down payment, pick months.</p></div>
          </Reveal>
          <Reveal delay={0.1} className="card flex items-center gap-4 p-6">
            <div className="text-5xl">🏬</div>
            <div><b>Pick up today</b><p className="text-sm text-mut">Check stock at Gulberg, DHA Phase 5 and Johar Town before you go.</p></div>
          </Reveal>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight">Shop by category</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {cats.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.03}>
              <Link href={`/shop?category=${c.slug}`} className="card lift flex flex-col items-center gap-2 px-2 py-4 text-center text-xs font-semibold">
                <span className="text-3xl">{c.icon}</span>{c.name}
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between">
          <div><h2 className="text-xl font-extrabold tracking-tight">Best sellers this season</h2><p className="text-sm text-mut">Ranked by units sold in our stores over the last 90 days</p></div>
          <Link href="/shop" className="text-sm font-semibold text-brand">See all →</Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {best.map((p, i) => <Reveal key={p.id} delay={i * 0.04}><ProductCard p={p} i={i} /></Reveal>)}
        </div>
      </section>

      <section className="mt-10 grid gap-4 rounded-[18px] bg-white p-6 text-sm md:grid-cols-4">
        {[["✅", "FBR-verified invoice", "Every sale is reported to FBR with a QR you can scan"],
          ["🛡️", "Official warranty", "Brand warranty, year of make shown on every product"],
          ["💳", "Pay your way", "Card, JazzCash, Easypaisa or Raast"],
          ["📅", "Track your plan", `See every due date and pay online. Plans from ${rs(2000)}/mo`]].map(([i, t, d]) => (
          <div key={t} className="flex gap-3"><span className="text-2xl">{i}</span><div><b>{t}</b><p className="text-mut">{d}</p></div></div>
        ))}
      </section>
    </div>
  );
}
