/** Format whole rupees as "Rs 54,900". */
export function rs(n: number | null | undefined): string {
  const v = Math.round(Number(n ?? 0));
  return (v < 0 ? "-Rs " : "Rs ") + Math.abs(v).toLocaleString("en-PK");
}
/** Compact form: Rs 1.51M, Rs 826K. */
export function rsShort(n: number): string {
  const a = Math.abs(n), s = n < 0 ? "-" : "";
  if (a >= 1e6) return `${s}Rs ${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`;
  if (a >= 1e3) return `${s}Rs ${(a / 1e3).toFixed(0)}K`;
  return `${s}Rs ${a.toFixed(0)}`;
}
export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
