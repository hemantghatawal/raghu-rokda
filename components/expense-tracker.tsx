"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownUp, CalendarDays, ChevronLeft, ChevronRight, CreditCard, FileText, Hash, Plus, Search, Sparkles, Table2, Tag, Trash2, Type, X } from "lucide-react";
import { createExpenses, deleteExpense, updateExpenseFields } from "@/app/actions/expenses";
import { budgetCycle, todayInIndia, DEFAULT_PAYMENT_MODES, formatExpenseAmount, spendingByCategory } from "@/lib/expenses";
import { PropertyCell, PropertyTag } from "@/components/expense-tracker-parts/property-cell";
import { BudgetComparison } from "@/components/expense-tracker-parts/budget-comparison";
import type { DashboardBudgetItem, DashboardCategory, Expense } from "@/lib/types";
import type { ExpenseInput } from "@/lib/validation";

const fieldClass = "focus-ring w-full min-w-0 rounded-sm border border-transparent bg-transparent px-3 py-2 text-sm hover:bg-row-hover focus:border-brand-700 focus:bg-white";
const toolClass = "focus-ring inline-flex items-center gap-1.5 rounded px-2 py-1.5 text-xs text-ink-500 hover:bg-black/5";
const columns = [{ name: "Name", icon: Type }, { name: "Date", icon: CalendarDays }, { name: "Amount", icon: Hash }, { name: "Category", icon: Tag }, { name: "Payment mode", icon: CreditCard }, { name: "Notes", icon: FileText }];

export function ExpenseTracker({ expenses, salaryDay, budgetItems, categories, onManageCategories, onAddWithAI }: {
  onAddWithAI: () => void;
  expenses: Expense[]; salaryDay: number; budgetItems: DashboardBudgetItem[]; categories: DashboardCategory[]; onManageCategories: () => void;
}) {
  const router = useRouter();
  const [offset, setOffset] = useState(0);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategory] = useState("");
  const [payment, setPayment] = useState("");
  const [sort, setSort] = useState("date-desc");
  const nameRef = useRef<HTMLInputElement>(null);
  const cycle = budgetCycle(salaryDay, todayInIndia(), offset);
  const periodExpenses = expenses.filter(item => item.date >= cycle.start && item.date <= cycle.end);
  const budgetTotal = budgetItems.reduce((sum, item) => sum + item.amount, 0);
  const total = periodExpenses.reduce((sum, item) => sum + item.amount, 0);
  const legacyLabels = [...new Set(expenses.filter((item) => item.category_id === null).map((item) => item.category))].sort();
  const categoryOptions = [...new Set([...categories.map((item) => item.name), ...legacyLabels])];
  const category = categoryOptions.includes(categoryFilter) ? categoryFilter : "";
  const visible = periodExpenses.filter(item =>
    (!category || item.category === category) && (!payment || item.payment_mode === payment) &&
    `${item.name} ${item.category} ${item.payment_mode} ${item.details ?? ""}`.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => sort === "amount-desc" ? b.amount - a.amount : sort === "amount-asc" ? a.amount - b.amount : sort === "name" ? a.name.localeCompare(b.name) : sort === "date-asc" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  const visibleTotal = visible.reduce((sum, item) => sum + item.amount, 0);
  const paymentOptions = [...new Set([...DEFAULT_PAYMENT_MODES, ...expenses.map(item => item.payment_mode)])];
  const filtered = Boolean(search || category || payment);

  function newRow() { setAdding(true); setError(null); requestAnimationFrame(() => nameRef.current?.focus()); }
  async function save(form: FormData) {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      await createExpenses([Object.fromEntries(form.entries())]);
      setAdding(false); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save expense."); }
    finally { setBusy(false); }
  }
  async function saveCell(item: Expense, field: keyof ExpenseInput, value: string) {
    await updateExpenseFields(item.id, { [field]: field === "amount" ? Number(value) : value });
    router.refresh();
  }
  async function remove(item: Expense) {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    setBusy(true); setError(null);
    try { await deleteExpense(item.id); router.refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete expense."); }
    finally { setBusy(false); }
  }

  return <section aria-label="Expenses database" className="rr-surface px-3 pb-5 pt-5 sm:px-6">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <h2 className="rr-display text-2xl font-semibold">Expenses</h2>
      <div className="flex items-center gap-1 pt-1">
        <button type="button" aria-label="Previous budget cycle" onClick={() => setOffset(value => value - 1)} className={toolClass}><ChevronLeft className="size-4" /></button>
        <div className="text-center"><p className="text-xs font-medium">{cycle.start} — {cycle.end}</p><p className="mt-1 text-[11px] text-ink-400">Salary cycle · day {salaryDay}</p></div>
        <button type="button" aria-label="Next budget cycle" onClick={() => setOffset(value => value + 1)} className={toolClass}><ChevronRight className="size-4" /></button>
        {offset !== 0 && <button type="button" onClick={() => setOffset(0)} className={toolClass}>Today</button>}
      </div>
    </div>
    <div className="mb-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
      <div><span className="mr-2 text-ink-400">Spent</span><span className="font-medium tabular-nums">{formatExpenseAmount(total)}</span></div>
      <div><span className="mr-2 text-ink-400">Budget</span><span className="tabular-nums">{formatExpenseAmount(budgetTotal)}</span></div>
      <div><span className="mr-2 text-ink-400">{total > budgetTotal ? "Over budget" : "Remaining"}</span><span className={`tabular-nums ${total > budgetTotal ? "text-danger-700" : "text-brand-700"}`}>{formatExpenseAmount(Math.abs(budgetTotal - total))}</span></div>
    </div>
    <BudgetComparison rows={spendingByCategory(budgetItems, periodExpenses)} legacyLabels={legacyLabels} categories={categories} />
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-faint">
      <div className="flex items-center gap-2 border-b-2 border-ink-700 px-1 py-2.5 text-sm font-medium"><Table2 className="size-4" /> All expenses <span className="text-xs font-normal text-ink-400">{visible.length}</span></div>
      <div className="flex flex-wrap items-center gap-1 pb-1">
        <button type="button" onClick={onAddWithAI} className={`${toolClass} text-brand-700`}><Sparkles className="size-3.5" aria-hidden /> Add with AI</button>
        <label className="flex items-center gap-1 rounded px-2 text-ink-400"><Search className="size-3.5" /><input aria-label="Search expenses" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} className="focus-ring w-28 rounded bg-transparent py-1.5 text-xs text-ink-700 sm:w-36" /></label>
        <label className={toolClass}><ArrowDownUp className="size-3.5" /><select aria-label="Sort expenses" value={sort} onChange={e => setSort(e.target.value)} className="max-w-32 bg-transparent"><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="amount-desc">Highest amount</option><option value="amount-asc">Lowest amount</option><option value="name">Name A–Z</option></select></label>
        <button type="button" onClick={newRow} disabled={busy} className="focus-ring rr-primary ml-1 !px-3"><Plus className="size-3.5" /> New expense</button>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-2 py-2">
      <label className={`${toolClass} border border-line-faint`}><Tag className="size-3" /><select aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)} className="max-w-40 bg-transparent"><option value="">All categories</option>{categoryOptions.map(value => <option key={value}>{value}</option>)}</select></label>
      <label className={`${toolClass} border border-line-faint`}><CreditCard className="size-3" /><select aria-label="Filter by payment mode" value={payment} onChange={e => setPayment(e.target.value)} className="max-w-40 bg-transparent"><option value="">All payment modes</option>{paymentOptions.map(value => <option key={value}>{value}</option>)}</select></label>
      {filtered && <button type="button" onClick={() => { setSearch(""); setCategory(""); setPayment(""); }} className={toolClass}><X className="size-3" /> Clear</button>}
      <button type="button" onClick={onManageCategories} className={toolClass}>Manage shared categories</button>
      <span className="ml-auto hidden text-[11px] text-ink-400 sm:block">Click a cell to edit</span>
    </div>
    {error && <p role="alert" className="mb-2 rounded border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">{error}</p>}
    <form id="new-expense" onSubmit={event => { event.preventDefault(); void save(new FormData(event.currentTarget)); }} />
    <datalist id="expense-category-options">{categories.map(({ id, name }) => <option key={id} value={name} />)}</datalist>
    <datalist id="expense-payment-options">{paymentOptions.map(value => <option key={value} value={value} />)}</datalist>
    <p className="mb-2 text-xs text-ink-500 lg:hidden">Swipe the table to see more columns.</p>
    <div className="rr-table-scroll pb-1" role="region" aria-label="Expenses table" tabIndex={0}><table className="rr-expense-table w-full min-w-[830px] table-fixed border-separate border-spacing-0 text-left text-sm">
      <colgroup><col className="w-36 sm:w-52" /><col className="w-32" /><col className="w-28" /><col className="w-40" /><col className="w-36" /><col className="w-52" /><col className="w-12" /></colgroup>
      <thead className="border-y border-line-faint text-xs text-ink-400"><tr>{columns.map(({ name, icon: Icon }) => <th key={name} className="border-r border-line-faint px-3 py-2 font-normal"><span className="flex items-center gap-2"><Icon className="size-3.5" />{name}</span></th>)}<th className="px-2"><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{visible.map(item => <tr key={item.id} className="group [&>td]:border-b align-top hover:bg-row-hover [&>td]:border-r [&>td]:border-line-faint [&>td]:p-0 [&>td:last-child]:border-r-0">
        <td><PropertyCell value={item.name} label={`name for ${item.name}`} onSave={value => saveCell(item, "name", value)}><span className="truncate font-medium">{item.name}</span></PropertyCell></td>
        <td><PropertyCell value={item.date} type="date" label={`date for ${item.name}`} onSave={value => saveCell(item, "date", value)} /></td>
        <td><PropertyCell value={String(item.amount)} type="number" label={`amount for ${item.name}`} onSave={value => saveCell(item, "amount", value)}><span className="ml-auto tabular-nums">{formatExpenseAmount(item.amount)}</span></PropertyCell></td>
        <td><PropertyCell value={item.category} list="expense-category-options" label={`category for ${item.name}`} onSave={value => saveCell(item, "category", value)}><PropertyTag value={item.category} /></PropertyCell></td>
        <td><PropertyCell value={item.payment_mode} list="expense-payment-options" label={`payment mode for ${item.name}`} onSave={value => saveCell(item, "payment_mode", value)}><PropertyTag value={item.payment_mode} neutral /></PropertyCell></td>
        <td><PropertyCell value={item.details ?? ""} type="notes" label={`notes for ${item.name}`} onSave={value => saveCell(item, "details", value)}><span className="line-clamp-2 break-words text-ink-500">{item.details || <span className="text-ink-300">Empty</span>}</span></PropertyCell></td>
        <td><button type="button" disabled={busy} onClick={() => remove(item)} aria-label={`Delete ${item.name}`} className="focus-ring m-1.5 rounded p-1.5 text-ink-300 hover:bg-danger-50 hover:text-danger-700 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"><Trash2 className="size-3.5" /></button></td>
      </tr>)}
      {adding && <tr className="[&>td]:border-b bg-brand-50/40 align-top [&>td]:border-r [&>td]:border-line-faint [&>td]:p-0">
        <td><input ref={nameRef} form="new-expense" name="name" aria-label="New expense name" required maxLength={120} placeholder="Untitled expense" className={fieldClass} disabled={busy} autoFocus /></td>
        <td><input form="new-expense" name="date" aria-label="New expense date" type="date" required defaultValue={offset === 0 ? todayInIndia() : cycle.start} className={fieldClass} disabled={busy} /></td>
        <td><input form="new-expense" name="amount" aria-label="New expense amount" type="number" min="0.01" step="0.01" max="9999999999.99" required placeholder="0.00" className={`${fieldClass} text-right`} disabled={busy} /></td>
        <td><input form="new-expense" name="category" aria-label="New expense category" list="expense-category-options" maxLength={60} required defaultValue={categories.some((item) => item.name === category) ? category : "Other"} className={fieldClass} disabled={busy} /></td>
        <td><input form="new-expense" name="payment_mode" aria-label="New expense payment mode" list="expense-payment-options" maxLength={60} required defaultValue={payment || "UPI"} className={fieldClass} disabled={busy} /></td>
        <td><input form="new-expense" name="details" aria-label="New expense notes" maxLength={500} placeholder="Empty" className={fieldClass} disabled={busy} /></td>
        <td><button type="button" aria-label="Cancel new expense" disabled={busy} onClick={() => setAdding(false)} className={toolClass}><X className="size-4" /></button></td>
      </tr>}
      </tbody>
    </table></div>
    {adding ? <div className="flex items-center gap-3 border-b border-line-faint py-2"><button form="new-expense" type="submit" disabled={busy} className="focus-ring rounded bg-ink-900 px-3 py-1.5 text-xs text-white">{busy ? "Saving…" : "Add expense"}</button><span className="text-xs text-ink-400">Tab between properties · Enter to add</span></div> : <button type="button" onClick={newRow} disabled={busy} className="focus-ring flex w-full items-center gap-2 border-b border-line-faint px-3 py-2 text-sm text-ink-400 hover:bg-row-hover"><Plus className="size-4" /> New expense</button>}
    {!visible.length && !adding && <p className="py-6 text-center text-sm text-ink-400">{filtered ? "No expenses match these filters." : "No expenses this cycle. Add an expense to get started."}</p>}
    <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-[11px] text-ink-400"><span>{visible.length} of {periodExpenses.length} expenses · Click to edit · Enter to save · Esc to cancel</span><span className="uppercase tracking-wide">Sum <span className="ml-2 text-xs font-medium tabular-nums text-ink-700">{formatExpenseAmount(visibleTotal)}</span></span></div>
    <p className="text-[11px] text-ink-400">Cycle totals include all expenses; the table sum follows your filters. Budget comparisons use your current monthly plan.</p>
  </section>;
}
