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
export const DEFAULT_EXPENSE_CATEGORIES = ["Food & groceries", "Housing", "Transport", "Utilities", "Shopping", "Health", "Entertainment", "Other"];
export const DEFAULT_PAYMENT_MODES = ["UPI", "Cash", "Debit card", "Credit card", "Bank transfer", "Other"];

export function formatExpenseAmount(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
}
