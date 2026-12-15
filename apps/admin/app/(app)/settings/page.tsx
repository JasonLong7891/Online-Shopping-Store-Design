import { MIN_DOWN_BPS, MARKUP_BPS } from "@store/core";
import { getScope } from "@/lib/session";
import { PageHead } from "@/components/page-head";

export const metadata = { title: "Settings" };
export default async function Settings() {
  await getScope(["owner"]);
  const pay = process.env.PAYMENT_PROVIDER ?? "mock", fbr = process.env.FBR_MODE ?? "mock", cam = !!process.env.CAMERA_RELAY_URL;
  const Row = ({ k, v, ok, note }: { k: string; v: string; ok: boolean; note: string }) => (
    <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 py-3"><b className="w-48">{k}</b><span className={ok ? "pill-ok" : "pill-warn"}>{v}</span><span className="text-sm text-mut">{note}</span></div>
  );
  return (
    <>
      <PageHead title="Settings" sub="Connections and business rules. Keys and passwords live in the server's .env file, never in the database." />
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="card p-5">
          <b className="text-base">Connections</b>
          <Row k="Online payments" v={pay === "mock" ? "Test mode" : pay} ok={pay !== "mock"} note={pay === "mock" ? "Payments succeed instantly. Set PAYMENT_PROVIDER=payfast after PayFast onboarding." : "Live"} />
          <Row k="FBR invoicing" v={fbr === "mock" ? "Test mode" : "Live"} ok={fbr !== "mock"} note={fbr === "mock" ? "Fake FBR numbers. Set FBR_MODE=live with the IRIS token per POS." : "Invoices go to FBR"} />
          <Row k="Camera relay" v={cam ? "Connected" : "Not set"} ok={cam} note={cam ? "MediaMTX" : "Set CAMERA_RELAY_URL once the store boxes are installed"} />
        </div>
        <div className="card p-5">
          <b className="text-base">Installment rules</b>
          <p className="mt-2 text-sm">Minimum down payment: <b>{MIN_DOWN_BPS / 100}%</b> (also enforced by the database, so no screen can go below it).</p>
          <table className="mt-3 w-full"><thead><tr><th className="th">Plan length</th><th className="th text-right">Service charge</th></tr></thead>
            <tbody>{Object.entries(MARKUP_BPS).map(([m, b]) => <tr key={m}><td className="td">{m} months</td><td className="td text-right">{b / 100}%</td></tr>)}</tbody></table>
          <p className="mt-3 text-xs text-mut">Changing these is a one-line change in packages/core/src/installments.ts, so the shop, the POS and the tests always agree.</p>
        </div>
      </div>
    </>
  );
}
