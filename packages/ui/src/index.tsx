import type { ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

const GRADS = ["from-blue-100 to-blue-50", "from-orange-100 to-orange-50", "from-emerald-100 to-emerald-50", "from-violet-100 to-violet-50", "from-pink-100 to-pink-50", "from-amber-100 to-amber-50"];
/** Product picture placeholder (emoji on a soft gradient) until real photos are uploaded. */
export function ProductArt({ emoji, seed = 0, className = "", size = "text-6xl" }: { emoji: string; seed?: number; className?: string; size?: string }) {
  return <div className={cx("grid place-items-center rounded-[14px] bg-gradient-to-br", GRADS[seed % GRADS.length], size, className)} aria-hidden>{emoji}</div>;
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: "ok" | "bad" | "warn" }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold text-mut">{label}</div>
      <div className="mt-1 text-2xl font-extrabold tracking-tight num">{value}</div>
      {note ? <div className={cx("mt-1 text-xs font-semibold", tone === "ok" && "text-green-700", tone === "bad" && "text-red-700", tone === "warn" && "text-amber-700", !tone && "text-mut")}>{note}</div> : null}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    paid: ["pill-ok", "✓ Paid"], synced: ["pill-ok", "✓ FBR synced"], ok: ["pill-ok", "✓ OK"], active: ["pill-info", "Active"], completed: ["pill-ok", "✓ Completed"],
    overdue: ["pill-bad", "! Overdue"], failed: ["pill-bad", "! FBR failed"], reorder: ["pill-warn", "⚠ Reorder"], out: ["pill-bad", "✕ Out of stock"],
    upcoming: ["pill-neutral", "Upcoming"], pending: ["pill-warn", "Pending"], fast: ["pill-ok", "▲ Fast"], slow: ["pill-bad", "▼ Slow"], normal: ["pill-neutral", "● Normal"],
  };
  const [cls, text] = map[status] ?? ["pill-neutral", status];
  return <span className={cls}>{text}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-mut">{children}</div>;
}
