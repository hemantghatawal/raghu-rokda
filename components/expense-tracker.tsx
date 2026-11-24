"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createExpenses, deleteExpense, updateExpense } from "@/app/actions/expenses";
import { budgetCycle, todayInIndia, DEFAULT_EXPENSE_CATEGORIES, DEFAULT_PAYMENT_MODES } from "@/lib/expenses";
import { formatExpenseAmount as formatCurrency } from "@/lib/expenses";
import type { Expense } from "@/lib/types";
import type { ExpenseInput } from "@/lib/validation";

const inputClass = "focus-ring min-w-0 w-full rounded-md border border-line bg-white px-3 py-2 text-sm";

export function ExpenseTracker({ expenses, salaryDay, budgetTotal, categories }: {
  expenses: Expense[]; salaryDay: number; budgetTotal: number; categories: string[];
}) {
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const cycle = budgetCycle(salaryDay, todayInIndia(), offset);
  const periodExpenses = expenses.filter(item => item.date >= cycle.start && item.date <= cycle.end);
  const total = periodExpenses.reduce((sum, item) => sum + item.amount, 0);
  const visible = periodExpenses.filter(item => `${item.name} ${item.category} ${item.payment_mode} ${item.details ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const categoryOptions = [...new Set([...categories, ...DEFAULT_EXPENSE_CATEGORIES, ...expenses.map(item => item.category)])];
  const paymentOptions = [...new Set([...DEFAULT_PAYMENT_MODES, ...expenses.map(item => item.payment_mode)])];

  async function save(form: FormData) {
    if (busy) return;
    setBusy(true); setError(null);
    const input = Object.fromEntries(form.entries()) as unknown as ExpenseInput;
    try {
      if (editing) await updateExpense(editing.id, input);
      else await createExpenses([input]);
      setEditing(null); setAdding(false); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save expense."); }
    finally { setBusy(false); }
  }
  async function remove(item: Expense) {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    setBusy(true); setError(null);
    try { await deleteExpense(item.id); router.refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete expense."); }
    finally { setBusy(false); }
  }

  return <section className="mb-5 overflow-hidden rounded-lg border border-line bg-white">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-faint p-4">
      <div><h2 className="font-semibold">Expense tracker</h2><p className="mt-1 text-xs text-ink-500">Track what you spend against your monthly plan.</p></div>
      <button type="button" onClick={() => { setEditing(null); setAdding(true); setError(null); }} disabled={busy} className="focus-ring rounded-md bg-ink-900 px-3 py-2 text-sm text-white">Add expense</button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas p-4">
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Previous budget cycle" onClick={() => setOffset(value => value - 1)} className="focus-ring rounded border border-line px-2 py-1">←</button>
        <div><p className="text-sm font-medium">{cycle.start} – {cycle.end}</p><p className="text-xs text-ink-500">Salary cycle · day {salaryDay}</p></div>
        <button type="button" aria-label="Next budget cycle" onClick={() => setOffset(value => value + 1)} className="focus-ring rounded border border-line px-2 py-1">→</button>
        {offset !== 0 && <button type="button" onClick={() => setOffset(0)} className="text-xs underline">Current</button>}
      </div>
      <div className="flex flex-wrap gap-6 text-sm">
        <div><p className="text-xs text-ink-500">Spent</p><strong>{formatCurrency(total)}</strong></div>
        <div><p className="text-xs text-ink-500">Monthly plan</p><strong>{formatCurrency(budgetTotal)}</strong></div>
        <div><p className="text-xs text-ink-500">{total > budgetTotal ? "Over budget" : "Remaining"}</p><strong className={total > budgetTotal ? "text-danger-700" : "text-brand-700"}>{formatCurrency(Math.abs(budgetTotal - total))}</strong></div>
      </div>
    </div>
    {error && <p role="alert" className="p-4 text-sm text-danger-700">{error}</p>}
    {(adding || editing) && <form key={editing?.id ?? "new"} action={save} className="grid gap-3 border-b border-line-faint p-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className="grid gap-1 text-xs text-ink-500">Date<input className={inputClass} name="date" type="date" required defaultValue={editing?.date ?? todayInIndia()} /></label>
      <label className="grid gap-1 text-xs text-ink-500">Name<input className={inputClass} name="name" required maxLength={120} defaultValue={editing?.name} placeholder="e.g. Lunch" /></label>
      <label className="grid gap-1 text-xs text-ink-500">Amount (₹)<input className={inputClass} name="amount" type="number" min="0.01" max="9999999999.99" step="0.01" required defaultValue={editing?.amount} /></label>
      <label className="grid gap-1 text-xs text-ink-500">Category · choose or type your own<input className={inputClass} name="category" list="expense-category-options" maxLength={60} required defaultValue={editing?.category ?? "Other"} /></label>
      <label className="grid gap-1 text-xs text-ink-500">Payment mode · choose or type your own<input className={inputClass} name="payment_mode" list="expense-payment-options" maxLength={60} required defaultValue={editing?.payment_mode ?? "UPI"} /></label>
      <label className="grid gap-1 text-xs text-ink-500">Notes<textarea className={inputClass} name="details" maxLength={500} rows={1} defaultValue={editing?.details ?? ""} /></label>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
        <button disabled={busy} className="focus-ring rounded-md bg-ink-900 px-3 py-2 text-sm text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Save expense"}</button>
        <button type="button" disabled={busy} onClick={() => { setEditing(null); setAdding(false); }} className="focus-ring rounded-md border border-line px-3 py-2 text-sm">Cancel</button>
      </div>
    </form>}
    <datalist id="expense-category-options">{categoryOptions.map(value => <option key={value} value={value} />)}</datalist>
    <datalist id="expense-payment-options">{paymentOptions.map(value => <option key={value} value={value} />)}</datalist>
    <div className="p-3"><input aria-label="Search expenses" placeholder="Search name, category, payment mode or notes…" value={search} onChange={e => setSearch(e.target.value)} className={inputClass} /></div>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead className="border-y border-line-faint bg-canvas text-xs text-ink-500"><tr>{["Date", "Name", "Amount", "Category", "Payment mode", "Notes", "Actions"].map(label => <th key={label} className="whitespace-nowrap px-4 py-2 font-medium">{label}</th>)}</tr></thead>
      <tbody>{visible.map(item => <tr key={item.id} className="border-b border-line-faint">
        <td className="whitespace-nowrap px-4 py-3">{item.date}</td><td className="px-4 py-3">{item.name}</td><td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatCurrency(item.amount)}</td><td className="px-4 py-3">{item.category}</td><td className="px-4 py-3">{item.payment_mode}</td><td className="min-w-40 max-w-xs break-words px-4 py-3">{item.details || "—"}</td>
        <td className="whitespace-nowrap px-4 py-3"><button type="button" disabled={busy} onClick={() => { setAdding(false); setEditing(item); setError(null); }} className="focus-ring rounded px-2 py-1" aria-label={`Edit ${item.name}`}>Edit</button><button type="button" disabled={busy} onClick={() => remove(item)} className="focus-ring rounded px-2 py-1 text-danger-700" aria-label={`Delete ${item.name}`}>Delete</button></td>
      </tr>)}</tbody>
    </table></div>
    {visible.length === 0 && <p className="p-8 text-center text-sm text-ink-500">{search ? "No matching expenses." : "No expenses in this salary cycle. Add one above or use the AI assistant to add several at once."}</p>}
    <p className="p-3 text-xs text-ink-500">{periodExpenses.length} expenses in this cycle. Comparisons use your current monthly plan.</p>
  </section>;
}
