import { describe, it, expect } from "vitest";
import { quotePlan, buildSchedule, minDownPayment, allocatePayment, planStatus, PlanError, fromPerMonth } from "../src/installments";
import { addMonths } from "../src/dates";
import { taxIncluded } from "../src/pricing";

describe("installment engine", () => {
  it("rejects down payments under 30%", () => {
    expect(() => quotePlan({ cashPrice: 54900, downPayment: 16000, months: 12 })).toThrow(PlanError);
    expect(minDownPayment(54900)).toBe(16470);
    expect(() => quotePlan({ cashPrice: 54900, downPayment: 16470, months: 12 })).not.toThrow();
  });
  it("matches the checkout example (Rs 74,800, 35% down, 12 months)", () => {
    const q = quotePlan({ cashPrice: 74800, downPayment: 26180, months: 12 });
    expect(q.financed).toBe(48620);
    expect(q.serviceCharge).toBe(8752);
    expect(q.financedTotal).toBe(57372);
    expect(q.monthly).toBe(4781);
    expect(q.monthly * 11 + q.lastInstallment).toBe(q.financedTotal);
  });
  it("rejects plan lengths that are not offered", () => {
    expect(() => quotePlan({ cashPrice: 10000, downPayment: 3000, months: 7 })).toThrow(/not offered/);
  });
  it("builds a schedule one month apart, clamping month ends", () => {
    const q = quotePlan({ cashPrice: 30000, downPayment: 9000, months: 3 });
    const s = buildSchedule(q, "2026-01-31");
    expect(s.map((r) => r.dueDate)).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(s.reduce((a, r) => a + r.amount, 0)).toBe(q.financedTotal);
  });
  it("allocates payments oldest first and reports overdue", () => {
    const rows = [
      { dueDate: "2026-10-15", amount: 1000, paidAmount: 1000 },
      { dueDate: "2026-11-15", amount: 1000, paidAmount: 0 },
      { dueDate: "2026-12-15", amount: 1000, paidAmount: 0 },
      { dueDate: "2027-01-15", amount: 1000, paidAmount: 0 },
    ];
    const st = planStatus(rows, "2026-12-20");
    expect(st.missed).toBe(2);
    expect(st.overdueAmount).toBe(2000);
    const { paid, leftover } = allocatePayment(rows, 1500);
    expect(paid).toEqual([1000, 1000, 500, 0]);
    expect(leftover).toBe(0);
  });
  it("from-per-month price uses 30% down over 12 months", () => {
    expect(fromPerMonth(54900)).toBe(Math.floor((54900 - 16470) * 1.18 / 12));
  });
});
describe("helpers", () => {
  it("addMonths handles leap years", () => expect(addMonths("2027-12-31", 2)).toBe("2028-02-29"));
  it("extracts 18% tax from inclusive totals", () => expect(taxIncluded(11800)).toBe(1800));
});
