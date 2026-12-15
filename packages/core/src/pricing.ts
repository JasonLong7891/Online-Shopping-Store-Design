/** Prices are tax-inclusive. Standard sales tax in Pakistan is 18%. */
export const SALES_TAX_BPS = 1800;
export function taxIncluded(total: number, bps = SALES_TAX_BPS): number {
  return Math.round(total - total / (1 + bps / 10000));
}
export const fmtCnic = (s: string) => s.replace(/\D/g, "").replace(/^(\d{5})(\d{7})(\d)$/, "$1-$2-$3");
export const isCnic = (s: string) => /^\d{5}-?\d{7}-?\d$/.test(s.trim());
export const normPhone = (s: string) => s.replace(/[^\d+]/g, "").replace(/^\+92/, "0");
