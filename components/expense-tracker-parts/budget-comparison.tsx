"use client";

import { useState } from "react";
import { mapExpenseCategory } from "@/app/actions/expenses";
import { formatExpenseAmount, spendingByCategory } from "@/lib/expenses";
import type { DashboardCategory } from "@/lib/types";

export function BudgetComparison({ rows, legacyLabels, categories }: {
  rows: ReturnType<typeof spendingByCategory>;
  legacyLabels: string[];
  categories: DashboardCategory[];
}) {
  return (
    <section aria-labelledby="budget-comparison-title" className="mb-5 overflow-hidden rounded-lg border border-line">
      <div className="border-b border-line-faint bg-brand-50 px-3 py-2.5">
        <h3 id="budget-comparison-title" className="font-semibold">Budget vs. spending</h3>
        <p className="text-xs text-ink-500">Spending this salary cycle compared with your current monthly plan.</p>
      </div>
      {rows.length ? (
        <table className="w-full table-fixed text-xs tabular-nums sm:text-sm">
          <thead className="text-ink-500">
            <tr>
              <th scope="col" className="w-[29%] px-2 py-2 text-left font-medium sm:px-3">Category</th>
              <th scope="col" className="px-1 py-2 text-right font-medium">Budgeted</th>
              <th scope="col" className="px-1 py-2 text-right font-medium">Spent</th>
              <th scope="col" className="px-2 py-2 text-right font-medium sm:px-3">Left</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line-faint">
                <th scope="row" className="break-words px-2 py-2 text-left font-medium sm:px-3">
                  {row.category}
                  {row.unlinked && <span className="block text-xs font-normal text-ink-500">Older label</span>}
                </th>
                <td className="break-words px-1 py-2 text-right">{row.budgeted ? formatExpenseAmount(row.budgeted) : "Unbudgeted"}</td>
                <td className="break-words px-1 py-2 text-right">{formatExpenseAmount(row.spent)}</td>
                <td className={`break-words px-2 py-2 text-right font-semibold sm:px-3 ${row.remaining < 0 ? "text-danger-700" : "text-brand-700"}`}>
                  {row.budgeted ? formatExpenseAmount(row.remaining) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="px-3 py-4 text-sm text-ink-500">Add budget items or log an expense to see the breakdown.</p>}
      {legacyLabels.length > 0 && (
        <details className="border-t border-line-faint p-3 text-sm">
          <summary className="focus-ring cursor-pointer rounded font-semibold text-brand-700">Map older expense labels ({legacyLabels.length})</summary>
          <p className="mb-2 mt-1 text-xs text-ink-500">Move every expense with an older label to a shared category, across all salary cycles.</p>
          <div className="divide-y divide-line-faint">
            {legacyLabels.map((label) => <CategoryMapping key={label} label={label} categories={categories} />)}
          </div>
        </details>
      )}
    </section>
  );
}

function CategoryMapping({ label, categories }: { label: string; categories: DashboardCategory[] }) {
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function save() {
    if (busy || !target) return;
    setBusy(true);
    setError(false);
    try {
      await mapExpenseCategory(label, target);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="flex flex-wrap items-center gap-2 py-2">
      <span className="min-w-24 flex-1 break-words">{label}</span>
      <select aria-label={`Shared category for ${label}`} value={target} onChange={(event) => setTarget(event.target.value)} disabled={busy} className="focus-ring min-h-9 max-w-full rounded border border-line px-2">
        <option value="">Choose a category</option>
        {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <button type="submit" disabled={busy || !target} className="focus-ring rr-secondary !min-h-9 !py-1">{busy ? "Moving…" : "Move expenses"}</button>
      {error && <p role="alert" className="w-full text-xs text-danger-700">Couldn’t move these expenses. Try again.</p>}
    </form>
  );
}
