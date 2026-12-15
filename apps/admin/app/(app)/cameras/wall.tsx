"use client";
import { useEffect, useRef, useState } from "react";
import { cx } from "@store/ui";

interface Tile { id: number; name: string; store: string; online: boolean; url: string | null }

export function CameraWall({ tiles, demo }: { tiles: Tile[]; demo: boolean }) {
  const [layout, setLayout] = useState<"grid" | "focus">("focus");
  const [focus, setFocus] = useState(tiles[0]?.id);
  const [now, setNow] = useState<Date | null>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const ordered = layout === "focus" ? [...tiles].sort((a, b) => (a.id === focus ? -1 : b.id === focus ? 1 : 0)) : tiles;
  const stamp = now ? now.toLocaleString("en-GB", { timeZone: "Asia/Karachi", hour12: false }).replace(",", "") : "";
  return (
    <div>
      <div className="mb-3 flex justify-end gap-2">
        <button onClick={() => setLayout("grid")} className={layout === "grid" ? "btn-dark py-1.5" : "btn-ghost py-1.5"}>▦ Grid</button>
        <button onClick={() => setLayout("focus")} className={layout === "focus" ? "btn-dark py-1.5" : "btn-ghost py-1.5"}>▣ 1 + 5</button>
        <button onClick={() => wallRef.current?.requestFullscreen?.()} className="btn-ghost py-1.5">⛶ Full screen</button>
      </div>
      <div ref={wallRef} className={cx("grid gap-3 bg-canvas", layout === "grid" ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-3")}>
        {ordered.map((c, i) => (
          <div key={c.id} onClick={() => { setFocus(c.id); setLayout("focus"); }}
            className={cx("relative cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900", layout === "focus" && i === 0 ? "col-span-2 row-span-2 aspect-video" : "aspect-video")}>
            {c.online && c.url ? <iframe src={c.url} title={c.name} className="absolute inset-0 size-full" allow="autoplay; fullscreen" />
              : c.online ? <DemoScene seed={c.id} /> : null}
            {!c.online && <div className="absolute inset-0 grid place-items-center text-center text-sm text-slate-300"><div><div className="text-3xl">📵</div><b>Camera offline</b><div className="text-xs text-slate-400">The store box is trying to reconnect</div></div></div>}
            <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-2.5 text-xs text-white">
              {c.online ? <span className="flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 font-bold"><span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE</span> : <span className="rounded-md bg-slate-600 px-2 py-0.5 font-bold">OFFLINE</span>}
              <b className="truncate">{c.name}</b><span className="ml-auto opacity-75">{demo && c.online ? "DEMO" : "0.4s · HD"}</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-2.5 font-mono text-[11px] text-white/80">
              <span>{c.store.toUpperCase()} · {stamp}</span>
              <span className="flex gap-1.5"><button onClick={(e) => { e.stopPropagation(); alertless(c.name); }} className="rounded bg-white/15 px-1.5 py-0.5" title="Snapshot">📷</button></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function alertless(name: string) { console.info(`Snapshot requested for ${name}. Snapshots are saved by the store box once connected.`); }

/** Animated placeholder so the wall can be reviewed before cameras are connected. */
function DemoScene({ seed }: { seed: number }) {
  return (
    <div className="absolute inset-0 opacity-70">
      <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,.03)_0,rgba(255,255,255,.03)_1px,transparent_1px,transparent_3px)]" />
      <div className="absolute bottom-0 left-1/2 h-2/3 w-[140%] -translate-x-1/2 bg-gradient-to-t from-white/10 to-transparent [clip-path:polygon(35%_0,65%_0,100%_100%,0_100%)]" />
      {[0, 1, 2].map((k) => (
        <div key={k} className="absolute bottom-[14%] h-[22%] w-[4%] rounded-t-full bg-white/20" style={{ left: `${20 + ((seed * 17 + k * 29) % 60)}%`, animation: `walk${k} ${6 + k * 2}s ease-in-out infinite alternate` }} />
      ))}
      <style>{`@keyframes walk0{to{transform:translateX(60px)}}@keyframes walk1{to{transform:translateX(-50px)}}@keyframes walk2{to{transform:translateX(30px)}}`}</style>
    </div>
  );
}
