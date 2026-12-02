/** Date-only calculations use UTC so month boundaries never depend on server timezone. */
export function todayInIndia(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function budgetCycle(salaryDay: number, today = todayInIndia(), offset = 0) {
  const date = new Date(today + "T00:00:00Z");
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  function boundary(m: number) {
    const lastDay = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, m, Math.min(salaryDay, lastDay)));
  }
  const startMonth = month - (date < boundary(month) ? 1 : 0) + offset;
  const start = boundary(startMonth);
  const next = boundary(startMonth + 1);
  const end = new Date(next.getTime() - 86400000);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}
export const DEFAULT_PAYMENT_MODES = ["UPI", "Cash", "Debit card", "Credit card", "Bank transfer", "Other"];

export function formatExpenseAmount(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
}

export function spendingByCategory(
  budget: { category_id: string; category: string; amount: number }[],
  expenses: { category_id: string | null; category: string; amount: number }[]
) {
  const totals = new Map<string, { key: string; category: string; budgeted: number; spent: number; unlinked: boolean }>();
  function row(key: string, category: string, unlinked = false) {
    const existing = totals.get(key);
    if (existing) return existing;
    const entry = { key, category, budgeted: 0, spent: 0, unlinked };
    totals.set(key, entry);
    return entry;
  }

  for (const item of budget) row(item.category_id, item.category).budgeted += Math.round(item.amount * 100);
  for (const item of expenses) {
    row(item.category_id ?? `legacy:${item.category}`, item.category, item.category_id === null).spent += Math.round(item.amount * 100);
  }

  return [...totals.values()].map(item => ({
    ...item,
    budgeted: item.budgeted / 100,
    spent: item.spent / 100,
    remaining: (item.budgeted - item.spent) / 100
  })).sort((a, b) => a.category.localeCompare(b.category));
}
