import { rs } from "@store/core";
import { SOLAR_STATUSES, listSolarRequests, solarRequestCounts, updateSolarRequest } from "@store/db/solar";
import { ExternalLink, Phone } from "lucide-react";
import { requireStaff, audit } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Flash } from "@/components/flash";
import { run, s, i } from "@/lib/form";

export const metadata = { title: "Solar requests" };
export const dynamic = "force-dynamic";

const solarUrl = () => (process.env.SOLAR_URL || "http://localhost:3002").replace(/\/$/, "");
const PILL: Record<string, string> = { new: "pill-info", contacted: "pill-neutral", surveyed: "pill-warn", quoted: "pill-pay", installed: "pill-ok", cancelled: "pill-bad" };

async function save(f: FormData) {
  "use server";
  const user = await requireStaff();
  const id = i(f, "id");
  await run(`/solar?status=${s(f, "filter")}`, "Request updated", async () => {
    await updateSolarRequest(id, { status: s(f, "status"), notes: s(f, "notes") });
    await audit(user.id, "update", "solar_request", id, { status: s(f, "status") });
  });
}

export default async function SolarRequests({ searchParams }: { searchParams: Promise<{ status?: string; ok?: string; err?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const [rows, counts] = await Promise.all([listSolarRequests(sp.status), solarRequestCounts()]);
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  const tab = (st: string | undefined, label: string, n: number) => (
    <a key={label} href={st ? `/solar?status=${st}` : "/solar"} className={`rounded-full px-3 py-1.5 text-sm font-medium ${sp.status === st ? "bg-yellow-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-yellow-50"}`}>{label} <span className="opacity-70">{n}</span></a>
  );
  return (
    <>
      <PageHead title="Solar requests" sub="Site-survey and installation requests from the solar design site, with the design each customer made.">
        <a href={solarUrl()} target="_blank" rel="noreferrer" className="btn-ghost"><ExternalLink className="size-4" />Open solar site</a>
      </PageHead>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="mb-4 flex flex-wrap gap-2">
        {tab(undefined, "All", all)}
        {SOLAR_STATUSES.map((st) => tab(st, st[0].toUpperCase() + st.slice(1), counts[st] ?? 0))}
      </div>
      {rows.length === 0 ? <div className="card p-10 text-center text-sm text-mut">No requests yet. They appear here when customers book a site survey on the solar site.</div> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-mut">SOL-{String(r.id).padStart(5, "0")} · {r.createdAt.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</p>
                  <p className="mt-0.5 text-base font-bold">{r.name} <span className={PILL[r.status] ?? "pill-neutral"}>{r.status}</span></p>
                  <p className="text-sm text-gray-600"><a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 font-medium text-yellow-700"><Phone className="size-3.5" />{r.phone}</a>{r.email ? ` · ${r.email}` : ""} · {r.city}</p>
                  <p className="text-sm text-gray-600">{r.address}{r.roofType ? ` · ${r.roofType}` : ""}{r.preferredDate ? ` · survey on ${r.preferredDate}` : ""}</p>
                  {r.message && <p className="mt-1 max-w-2xl text-sm italic text-gray-600">"{r.message}"</p>}
                </div>
                <div className="text-right">
                  {r.systemKw ? <p className="text-lg font-extrabold">{r.systemKw} kW <span className="text-sm font-semibold text-mut">{r.systemType}</span></p> : <p className="text-sm text-mut">No design attached</p>}
                  {r.batteryKwh && r.batteryKwh !== "0" && <p className="text-sm text-gray-600">{r.batteryKwh} kWh battery</p>}
                  {r.estimate > 0 && <p className="text-sm font-semibold">{rs(r.estimate)}</p>}
                  {r.design && <a href={`${solarUrl()}/quote?d=${r.design}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-yellow-700">Open their quote<ExternalLink className="size-3" /></a>}
                </div>
              </div>
              <form action={save} className="mt-3 flex flex-wrap items-end gap-2 border-t border-gray-100 pt-3">
                <input type="hidden" name="id" value={r.id} /><input type="hidden" name="filter" value={sp.status ?? ""} />
                <div><label className="label" htmlFor={`st-${r.id}`}>Status</label>
                  <select id={`st-${r.id}`} name="status" defaultValue={r.status} className="input py-2">{SOLAR_STATUSES.map((st) => <option key={st}>{st}</option>)}</select></div>
                <div className="min-w-60 flex-1"><label className="label" htmlFor={`n-${r.id}`}>Notes</label><input id={`n-${r.id}`} name="notes" defaultValue={r.notes} className="input py-2" placeholder="Call notes, survey findings, final price…" /></div>
                <button className="btn-primary py-2">Save</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
