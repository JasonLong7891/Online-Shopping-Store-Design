import type { Metadata } from "next";
import { DEFAULT_DESIGN, decodeDesign, type ProductOption } from "@store/core";
import { solarCatalogue } from "@store/db/solar";
import { Calculator } from "@/components/calculator";

export const metadata: Metadata = { title: "Design my solar system", description: "Add your appliances and get the right solar system size in kW, with panels, inverter, battery and a full price." };
export const dynamic = "force-dynamic";

/** Only what the calculator needs: the best-value panel and battery, and every inverter (it picks by size and type). */
function trim(all: ProductOption[]): ProductOption[] {
  const best = (list: ProductOption[], by: (p: ProductOption) => number) => list.sort((a, b) => by(a) - by(b)).slice(0, 1);
  return [
    ...best(all.filter((p) => p.panelW && p.panelW >= 500 && p.panelW <= 720), (p) => p.price / p.panelW!),
    ...best(all.filter((p) => p.batteryKwh && p.batteryKwh >= 2.4 && p.batteryKwh <= 16), (p) => p.price / p.batteryKwh!),
    ...all.filter((p) => p.inverterKw).map((p) => ({ ...p, image: null })),
  ];
}

export default async function DesignPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d } = await searchParams;
  const catalogue = await solarCatalogue().catch(() => []);
  return (
    <div className="bg-gradient-to-b from-yellow-50/70 to-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 md:px-6 md:py-10 lg:pb-10">
        <p className="pill-info">Free · takes 2 minutes</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 md:text-4xl">Design your <span className="text-gradient">solar system</span></h1>
        <p className="mt-2 max-w-2xl text-gray-600">Tell us what you run at home. We work out the system size in kilowatts, the panels, inverter and battery you need, and what it costs installed.</p>
        <div className="mt-8"><Calculator initial={decodeDesign(d) ?? DEFAULT_DESIGN} catalogue={trim(catalogue)} /></div>
      </div>
    </div>
  );
}
