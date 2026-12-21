"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { localPhoto, productEmoji, productImages } from "./media";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/**
 * <img> that swaps to `fallback` when the photo cannot load (offline, source moved).
 * Also catches failures that happen before React hydrates, which onError alone misses.
 */
export function Photo({ src: original, alt, className, fallback = null, eager }: { src?: string | null; alt: string; className?: string; fallback?: ReactNode; eager?: boolean }) {
  const src = localPhoto(original);
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0 && src) setFailed(src);
  }, [src]);
  if (!src || failed === src) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer"
      onError={() => setFailed(src)} className={className} />
  );
}

export interface ProductImageProps {
  sku?: string | null;
  /** The product's `image` column: an emoji placeholder or a photo URL. */
  image?: string | null;
  name: string;
  /** Which photo of the gallery to show (0 = main). */
  index?: number;
  /** Size of the box (Tailwind classes). */
  className?: string;
  /** Extra classes for the <img>. */
  imgClassName?: string;
  /** Emoji size if no photo can be shown. */
  fallbackSize?: string;
  eager?: boolean;
}

/**
 * Product photo on a soft gray tile, Dhoondlai style. White-background studio shots are blended into the
 * tile with mix-blend-multiply so they look cut out. Falls back to the emoji placeholder if the photo is
 * missing or fails to load.
 */
export function ProductImage({ sku, image, name, index = 0, className = "", imgClassName = "", fallbackSize = "text-5xl", eager }: ProductImageProps) {
  const list = productImages({ sku, image });
  const src = list[index] ?? list[0];
  return (
    <div className={cx("relative grid place-items-center overflow-hidden rounded-lg bg-gray-50", className)}>
      <Photo src={src} alt={name} eager={eager} className={cx("h-full w-full object-contain mix-blend-multiply", imgClassName)}
        fallback={<span className={cx("select-none", fallbackSize)} aria-label={name} role="img">{productEmoji(image)}</span>} />
    </div>
  );
}

/** Gallery for the product page: big photo plus clickable thumbnails. */
export function ProductGallery({ sku, image, name }: { sku?: string | null; image?: string | null; name: string }) {
  const list = productImages({ sku, image });
  const [active, setActive] = useState(0);
  const current = list[Math.min(active, Math.max(list.length - 1, 0))];
  const emoji = <span className="select-none text-[140px]" aria-label={name} role="img">{productEmoji(image)}</span>;
  return (
    <div>
      <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 sm:aspect-[4/3]">
        <Photo key={current} src={current} alt={name} eager fallback={emoji}
          className="h-full w-full animate-[fade-in_.35s_ease-out] object-contain p-6 mix-blend-multiply sm:p-10" />
        {list.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-gray-600 shadow-sm">{Math.min(active, list.length - 1) + 1} / {list.length}</span>}
      </div>
      {list.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {list.map((s, i) => (
            <button key={s} type="button" onClick={() => setActive(i)} aria-label={`Photo ${i + 1} of ${name}`}
              className={cx("grid aspect-square place-items-center overflow-hidden rounded-lg border-2 bg-gray-50 p-1.5 transition", i === active ? "border-yellow-500 shadow-sm" : "border-transparent hover:border-yellow-200")}>
              <Photo src={s} alt="" className="h-full w-full object-contain mix-blend-multiply" fallback={<span className="text-2xl">{productEmoji(image)}</span>} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
