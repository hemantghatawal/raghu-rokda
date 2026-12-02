import { describe, expect, it } from "vitest";
import { budgetCycle, spendingByCategory, todayInIndia } from "./expenses";
import { expenseSchema } from "./validation";

describe("salary cycles", () => {
  it("starts on payday and includes the day before the next payday", () => {
    expect(budgetCycle(25, "2026-11-24")).toEqual({ start: "2026-10-25", end: "2026-11-24" });
    expect(budgetCycle(25, "2026-11-25")).toEqual({ start: "2026-11-25", end: "2026-12-24" });
  });
  it("clamps short months without drifting subsequent paydays", () => {
    expect(budgetCycle(31, "2026-02-28")).toEqual({ start: "2026-02-28", end: "2026-03-30" });
    expect(budgetCycle(31, "2024-02-29")).toEqual({ start: "2024-02-29", end: "2024-03-30" });
    expect(budgetCycle(31, "2026-03-30")).toEqual({ start: "2026-02-28", end: "2026-03-30" });
  });
  it("navigates across years and calendar-month defaults", () => {
    expect(budgetCycle(1, "2026-01-15", -1)).toEqual({ start: "2025-12-01", end: "2025-12-31" });
    expect(budgetCycle(31, "2026-12-31", 1)).toEqual({ start: "2027-01-31", end: "2027-02-27" });
  });
  it("uses the Indian date even before UTC midnight", () => {
    expect(todayInIndia(new Date("2026-11-24T20:00:00Z"))).toBe("2026-11-25");
  });
});

describe("expense validation", () => {
  const item = { date: "2026-11-24", name: "Lunch", amount: "250.50", category: "Food", payment_mode: "My wallet", details: "" };
  it("accepts custom choices and decimal amounts", () => {
    expect(expenseSchema.parse(item)).toEqual({ ...item, amount: 250.5, details: null });
  });
  it("rejects impossible dates, missing methods and invalid amounts", () => {
    for (const patch of [{ date: "2026-02-29" }, { date: "2026-04-31" }, { payment_mode: " " }, { category: "" }, { amount: 0 }, { amount: -2 }, { amount: 0.001 }, { amount: Infinity }]) {
      expect(expenseSchema.safeParse({ ...item, ...patch }).success).toBe(false);
    }
  });
});

it("compares linked categories even after a rename and keeps older labels unbudgeted", () => {
  const rows = spendingByCategory(
    [{ category_id: "food", category: "Groceries", amount: 100.10 },
     { category_id: "food", category: "Groceries", amount: 10.20 }],
    [{ category_id: "food", category: "Old name", amount: 120.35 },
     { category_id: null, category: "Food & groceries", amount: 15 }]
  );
  expect(rows.find((row) => row.key === "food")).toMatchObject({
    category: "Groceries", budgeted: 110.30, spent: 120.35, remaining: -10.05
  });
  expect(rows.find((row) => row.unlinked)).toMatchObject({ budgeted: 0, spent: 15 });
});
