"use client";
import { useSyncExternalStore } from "react";

/** A product picked for comparison. Kept in the browser (localStorage), so it survives page changes. */
export interface CompareItem { id: number; slug: string; sku?: string; name: string; image: string; price: number; category: string; categoryName: string }
export interface CompareState { items: CompareItem[]; notice?: string }

export const MAX_COMPARE = 2;
const KEY = "ys_compare";
const EVENT = "ys-compare";
const EMPTY: CompareState = { items: [] };
let cache: { raw: string | null; value: CompareState } = { raw: null, value: EMPTY };

function read(): CompareState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cache.raw) return cache.value;
    const value = raw ? { items: (JSON.parse(raw) as CompareItem[]).slice(0, MAX_COMPARE) } : EMPTY;
    cache = { raw, value };
    return value;
  } catch { return EMPTY; }
}
function write(items: CompareItem[], notice?: string) {
  try { window.localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: keep in memory only */ }
  cache = { raw: JSON.stringify(items), value: { items, notice } };
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
}

export function useCompare() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Adds or removes a product. Only products from the same category can be compared. */
export function toggleCompare(item: CompareItem) {
  const { items } = read();
  if (items.some((i) => i.id === item.id)) return write(items.filter((i) => i.id !== item.id));
  if (items.length && items[0].category !== item.category)
    return write([item], `Started a new comparison: you can only compare ${item.categoryName.toLowerCase()} with ${item.categoryName.toLowerCase()}.`);
  if (items.length >= MAX_COMPARE) return write([items[0], item], `You can compare ${MAX_COMPARE} products at a time, so we replaced the second one.`);
  write([...items, item]);
}

export function clearCompare() { write([]); }

export function compareHref(items: Pick<CompareItem, "slug">[]) {
  const [a, b] = items;
  return `/compare?${new URLSearchParams({ ...(a ? { a: a.slug } : {}), ...(b ? { b: b.slug } : {}) })}`;
}
