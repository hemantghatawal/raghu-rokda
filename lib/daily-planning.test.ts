import { describe, expect, it } from "vitest";
import { calculateWorkdayEarnings, dailyPlanningAmount, formatDailyCurrency } from "./finance";

describe("daily planning averages", () => {
  it("spreads monthly budget and EMI totals over the same 30-day basis", () => {
    expect(dailyPlanningAmount(30000)).toBe(1000);
    expect(dailyPlanningAmount(4500 + 3000)).toBe(250);
  });
  it("handles empty plans and preserves fractional amounts until display", () => {
    expect(dailyPlanningAmount(0)).toBe(0);
    expect(dailyPlanningAmount(1000)).toBeCloseTo(33.3333333333);
    expect(formatDailyCurrency(dailyPlanningAmount(1000))).toBe("₹33.33");
    expect(formatDailyCurrency(dailyPlanningAmount(1))).toBe("₹0.03");
  });
});

describe("workday earnings", () => {
  it("multiplies the settings hourly rate by scheduled daily hours", () => {
    expect(calculateWorkdayEarnings(44000, 22, 8)).toEqual({ hourlyRate: 250, dailyEarnings: 2000 });
    expect(calculateWorkdayEarnings(44000, 22, 4)).toEqual({ hourlyRate: 500, dailyEarnings: 2000 });
    expect(calculateWorkdayEarnings(44000, 20, 8)).toEqual({ hourlyRate: 275, dailyEarnings: 2200 });
  });
  it("handles fractional schedules without rounding before multiplication", () => {
    const result = calculateWorkdayEarnings(50000, 22, 7.5);
    expect(result.hourlyRate).toBeCloseTo(303.030303);
    expect(result.dailyEarnings).toBeCloseTo(2272.727273);
  });
  it("handles an unset salary and invalid draft settings", () => {
    for (const args of [[0, 22, 8], [44000, 0, 8], [44000, 22, 0], [NaN, 22, 8], [44000, 22, Infinity]]) {
      expect(calculateWorkdayEarnings(args[0], args[1], args[2])).toEqual({ hourlyRate: 0, dailyEarnings: 0 });
    }
  });
});
