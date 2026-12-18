import Link from "next/link";
import { db, cameras, cameraAccessLog, users, stores, inArray, eq, desc, asc } from "@/lib/db";
import { signedCameraUrl } from "@store/core/server";
import { cx } from "@store/ui";
import { getScope } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { CameraWall } from "./wall";

export const metadata = { title: "Cameras" };
export const dynamic = "force-dynamic";

export default async function Cameras({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams;
  const { user, store } = await getScope(["owner", "manager"]);
  const all = await db.select().from(cameras).where(inArray(cameras.storeId, user.stores.map((s) => s.id))).orderBy(asc(cameras.storeId), asc(cameras.sort));
  const pick = sp.s === "all" ? "all" : Number(sp.s) || store?.id || user.stores[0].id;
  const shown = all.filter((c) => pick === "all" || c.storeId === pick);
  // Every view is logged, so staff know camera access is accountable
  await db.insert(cameraAccessLog).values((pick === "all" ? user.stores.map((s) => s.id) : [pick]).map((storeId) => ({ userId: user.id, storeId })));
  const log = await db.select({ l: cameraAccessLog, u: users.name, role: users.role, s: stores.name }).from(cameraAccessLog).innerJoin(users, eq(users.id, cameraAccessLog.userId)).innerJoin(stores, eq(stores.id, cameraAccessLog.storeId))
    .where(inArray(cameraAccessLog.storeId, user.stores.map((s) => s.id))).orderBy(desc(cameraAccessLog.id)).limit(8);
  const relay = !!process.env.CAMERA_RELAY_URL;
  const storeName = (id: number) => user.stores.find((s) => s.id === id)?.name ?? "";
  const tiles = shown.map((c) => ({ id: c.id, name: c.name, store: storeName(c.storeId), online: c.isOnline, url: c.isOnline ? signedCameraUrl(c.streamKey) : null }));
  const offline = all.filter((c) => !c.isOnline);
  return (
    <>
      <PageHead title="Cameras" sub="Live view · only owners and managers can see this page" />
      <div className="mb-4 flex flex-wrap gap-2">
        {user.stores.map((s) => { const cs = all.filter((c) => c.storeId === s.id); return (
          <Link key={s.id} href={`/cameras?s=${s.id}`} className={cx("rounded-full px-4 py-2 text-sm font-semibold", pick === s.id ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200" : "bg-white text-ink-2")}>{s.name} · {cs.filter((c) => c.isOnline).length}/{cs.length}{cs.some((c) => !c.isOnline) ? " ⚠" : ""}</Link>); })}
        {user.stores.length > 1 && <Link href="/cameras?s=all" className={cx("rounded-full px-4 py-2 text-sm font-semibold", pick === "all" ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200" : "bg-white text-ink-2")}>All stores wall ({all.length})</Link>}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <CameraWall tiles={tiles} demo={!relay} />
        <div className="space-y-5">
          <div className="card p-5 text-sm">
            <b className="text-base">Store status</b>
            {[["Camera box", offline.some((c) => pick === "all" || c.storeId === pick) ? ["pill-warn", "Online · 1 camera down"] : ["pill-ok", "● Online"]],
              ["Encrypted tunnel", relay ? ["pill-ok", "● Connected"] : ["pill-neutral", "Not set up yet"]],
              ["Recording (NVR)", ["pill-ok", "● 14 days stored"]],
              ["Video relay", relay ? ["pill-ok", "● MediaMTX"] : ["pill-warn", "Demo mode"]]].map(([k, [cls, v]]) => (
              <div key={k as string} className="flex items-center justify-between border-b border-gray-100 py-2.5"><span>{k as string}</span><span className={cls}>{v}</span></div>))}
            {!relay && <p className="mt-3 text-xs text-mut">Showing demo tiles. Put a small camera box (go2rtc) in each store, connect it with Tailscale, set CAMERA_RELAY_URL, and real video appears here. See the deployment guide.</p>}
          </div>
          <div className="card p-5 text-sm">
            <b className="text-base">Events</b>
            <ul className="mt-2 space-y-2">
              {offline.map((c) => <li key={c.id} className="flex gap-3"><span className="grid size-9 place-items-center rounded-lg bg-red-50">📹</span><div><b>Camera offline</b><div className="text-xs text-mut">{storeName(c.storeId)} · {c.name}</div></div></li>)}
              {!offline.length && <li className="text-mut">All cameras online</li>}
            </ul>
          </div>
          <div className="card p-5 text-sm">
            <b className="text-base">Who viewed cameras</b>
            <ul className="mt-2 divide-y divide-gray-100">{log.map(({ l, u, role, s }) => <li key={l.id} className="flex justify-between py-1.5"><span>{u} <span className="text-mut">({role}) · {s}</span></span><span className="text-xs text-mut">{l.createdAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" })}</span></li>)}</ul>
          </div>
        </div>
      </div>
    </>
  );
}
