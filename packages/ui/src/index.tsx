import type { ReactNode } from "react";

export { Photo, ProductImage, ProductGallery } from "./product-image";
export { PRODUCT_MEDIA, CATEGORY_MEDIA, LIFESTYLE, productImages, productEmoji, localPhoto, allStaticMedia } from "./media";

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

const GRADS = ["from-yellow-50 to-amber-50", "from-gray-50 to-gray-100", "from-orange-50 to-yellow-50", "from-stone-50 to-gray-100"];
/** Emoji placeholder on a soft tile. Prefer <ProductImage>, which shows the real photo and falls back to this look. */
export function ProductArt({ emoji, seed = 0, className = "", size = "text-6xl" }: { emoji: string; seed?: number; className?: string; size?: string }) {
  return <div className={cx("grid place-items-center rounded-lg bg-gradient-to-br", GRADS[seed % GRADS.length], size, className)} aria-hidden>{emoji}</div>;
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: "ok" | "bad" | "warn" }) {
  return (
    <div className="card relative overflow-hidden p-4 transition-all duration-300 hover:shadow-md">
      <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-yellow-400 to-yellow-600" aria-hidden />
      <div className="text-xs font-semibold uppercase tracking-wide text-mut">{label}</div>
      <div className="mt-1.5 text-2xl font-extrabold tracking-tight num">{value}</div>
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
  return <div className="rounded-xl border border-dashed border-gray-200 bg-white p-10 text-center text-sm text-mut">{children}</div>;
}
