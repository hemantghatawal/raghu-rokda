import { describe, expect, it } from "vitest";
import { calculateLoanProgress } from "./loan-progress";
import { normalizeDebtItem } from "./normalize";
import { buildPlannerSummary, buildForecast } from "./finance";

const loan = { id: "loan", name: "Laptop", emoji: null, amount: 1200, original_principal: 1200, emis_paid: 3, monthly_emi: 110, interest_rate: 12, tenure_months: 12, details: null, sort_order: 0 };

describe("EMI progress", () => {
  it("splits past repayments into principal and reducing-balance interest", () => {
    const result = calculateLoanProgress(1200, 12, 110, 3);
    expect(result.totalPaid).toBe(330);
    expect(result.interestPaid).toBeCloseTo(33.0502);
    expect(result.principalPaid).toBeCloseTo(296.9498);
    expect(result.remainingBalance).toBeCloseTo(903.0502);
    expect(result.totalInstallments).toBe(12);
    expect(result.remainingInstallments).toBe(9);
    expect(result.interestPaid + result.remainingInterest).toBeCloseTo(calculateLoanProgress(1200, 12, 110, 0).remainingInterest);
  });
  it("caps the last installment and handles interest-free loans", () => {
    const result = calculateLoanProgress(1000, 0, 300, 4);
    expect(result).toEqual({ totalInstallments: 4, paidInstallments: 4, remainingInstallments: 0, remainingBalance: 0, totalPaid: 1000, principalPaid: 1000, interestPaid: 0, remainingInterest: 0 });
  });
  it("rejects impossible payment histories and non-amortizing loans", () => {
    for (const args of [[1200, 12, 12, 0], [1000, 0, 300, 5], [1200, 12, 110, 1.5], [1200, 12, 110, -1], [0, 12, 110, 0], [1200, -1, 110, 0]]) {
      expect(() => calculateLoanProgress(args[0], args[1], args[2], args[3])).toThrow();
    }
  });
  it("uses the remaining balance and remaining installments in planner forecasts", () => {
    const normalized = normalizeDebtItem(loan);
    expect(normalized.amount).toBeCloseTo(903.0502);
    const forecast = buildForecast({ monthlySalary: 10000, budgetItems: [], debtItems: [normalized], wishlistItems: [], startDate: new Date(2026, 11, 1) });
    expect(forecast.debtForecasts[0].monthsFromNow).toBe(9);
  });
  it("removes fully paid loans from total debt and monthly EMI pressure", () => {
    const normalized = normalizeDebtItem({ ...loan, emis_paid: 12 });
    const summary = buildPlannerSummary({ monthlySalary: 10000, budgetItems: [], debtItems: [normalized], wishlistItems: [] });
    expect(summary.totalDebt).toBe(0);
    expect(summary.monthlyEmiTotal).toBe(0);
    expect(normalized.monthly_emi).toBe(110);
  });
  it("preserves manually entered balances for untracked loans", () => {
    expect(normalizeDebtItem({ ...loan, original_principal: null }).amount).toBe(1200);
  });
});
