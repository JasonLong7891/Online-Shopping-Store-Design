/**
 * Installment engine. The same rules run in the shop, the POS and the database check constraint.
 * - Down payment must be at least MIN_DOWN_BPS of the cash price (default 30%).
 * - Service charge (markup) depends on the number of months.
 * - Monthly amounts are whole rupees; the last installment absorbs rounding.
 */
import { addMonths } from "./dates";

export const MIN_DOWN_BPS = 3000; // 30%
export const MARKUP_BPS: Record<number, number> = { 3: 500, 6: 1000, 9: 1400, 12: 1800 };
export const PLAN_MONTHS = [3, 6, 9, 12] as const;

export interface PlanInput {
  cashPrice: number;
  downPayment: number;
  months: number;
  markupBps?: number;
  minDownBps?: number;
  startDate?: string; // ISO date of the sale; first installment is one month later
}

export interface PlanQuote {
  cashPrice: number;
  downPayment: number;
  downPct: number;
  months: number;
  markupBps: number;
  financed: number;
  serviceCharge: number;
  financedTotal: number;
  monthly: number;
  lastInstallment: number;
  totalPayable: number;
}

export class PlanError extends Error {}

export function minDownPayment(cashPrice: number, minDownBps = MIN_DOWN_BPS): number {
  return Math.ceil((cashPrice * minDownBps) / 10000);
}

export function quotePlan(input: PlanInput): PlanQuote {
  const { cashPrice, downPayment, months } = input;
  const minDownBps = input.minDownBps ?? MIN_DOWN_BPS;
  if (!Number.isInteger(cashPrice) || cashPrice <= 0) throw new PlanError("Cash price must be a positive whole amount");
  if (!Number.isInteger(downPayment) || downPayment < 0) throw new PlanError("Down payment must be a whole amount");
  if (downPayment < minDownPayment(cashPrice, minDownBps))
    throw new PlanError(`Down payment must be at least ${minDownBps / 100}% of the cash price (Rs ${minDownPayment(cashPrice, minDownBps).toLocaleString("en-PK")})`);
  if (downPayment >= cashPrice) throw new PlanError("Down payment covers the full price, so no plan is needed");
  const markupBps = input.markupBps ?? MARKUP_BPS[months];
  if (markupBps === undefined) throw new PlanError(`Plans of ${months} months are not offered`);
  const financed = cashPrice - downPayment;
  const serviceCharge = Math.round((financed * markupBps) / 10000);
  const financedTotal = financed + serviceCharge;
  const monthly = Math.floor(financedTotal / months);
  const lastInstallment = financedTotal - monthly * (months - 1);
  return {
    cashPrice, downPayment, downPct: downPayment / cashPrice, months, markupBps,
    financed, serviceCharge, financedTotal, monthly, lastInstallment,
    totalPayable: downPayment + financedTotal,
  };
}

export interface ScheduleRow { number: number; dueDate: string; amount: number }

export function buildSchedule(q: PlanQuote, startDate: string): ScheduleRow[] {
  return Array.from({ length: q.months }, (_, i) => ({
    number: i + 1,
    dueDate: addMonths(startDate, i + 1),
    amount: i === q.months - 1 ? q.lastInstallment : q.monthly,
  }));
}

/** Monthly amount shown on product cards: 30% down, 12 months. */
export function fromPerMonth(cashPrice: number, months = 12): number {
  const q = quotePlan({ cashPrice, downPayment: minDownPayment(cashPrice), months });
  return q.monthly;
}

export interface ScheduleState { dueDate: string; amount: number; paidAmount: number }

/** Spread a payment across unpaid installments, oldest first. Returns the new paid amounts. */
export function allocatePayment(rows: ScheduleState[], amount: number): { paid: number[]; leftover: number } {
  let left = amount;
  const paid = rows.map((r) => {
    const owed = r.amount - r.paidAmount;
    const take = Math.max(0, Math.min(owed, left));
    left -= take;
    return r.paidAmount + take;
  });
  return { paid, leftover: left };
}

export function planStatus(rows: ScheduleState[], today: string) {
  const outstanding = rows.reduce((s, r) => s + (r.amount - r.paidAmount), 0);
  const overdueRows = rows.filter((r) => r.dueDate < today && r.paidAmount < r.amount);
  const overdueAmount = overdueRows.reduce((s, r) => s + (r.amount - r.paidAmount), 0);
  const next = rows.find((r) => r.paidAmount < r.amount);
  return {
    outstanding,
    overdueAmount,
    missed: overdueRows.length,
    nextDue: next ? { dueDate: next.dueDate, amount: next.amount - next.paidAmount } : null,
    paidCount: rows.filter((r) => r.paidAmount >= r.amount).length,
    completed: outstanding <= 0,
  };
}
