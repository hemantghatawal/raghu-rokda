import { describe, expect, it } from "vitest";
import { dailyPlanningAmount, formatDailyCurrency } from "./finance";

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
