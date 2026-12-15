/** Date helpers working on ISO "YYYY-MM-DD" strings (no time zone surprises). */
export function toISO(d: Date): string {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
/** Add months, clamping to the end of shorter months (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(iso: string, n: number): string {
  const d = parseISO(iso);
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return toISO(target);
}
export function addDays(iso: string, n: number): string {
  const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d);
}
export const monthStart = (iso: string) => iso.slice(0, 7) + "-01";
export function today(): string { return toISO(new Date()); }
export function daysBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}
