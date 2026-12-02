"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { updateDebtProgress } from "@/app/actions/planner";
import { calculateLoanProgress } from "@/lib/loan-progress";
import { formatDailyCurrency } from "@/lib/finance";
import type { DashboardDebtItem } from "@/lib/types";

export function DebtEmiProgress({ debt }: { debt: DashboardDebtItem }) {
  const router = useRouter();
  const [editing, setEditing] = useState(debt.original_principal === null);
  const [principal, setPrincipal] = useState(String(debt.original_principal ?? ""));
  const [paid, setPaid] = useState(String(debt.emis_paid));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (debt.monthly_emi === null || debt.interest_rate === null) return null;
  const progress = debt.original_principal === null ? null : calculateLoanProgress(debt.original_principal, debt.interest_rate, debt.monthly_emi, debt.emis_paid);

  async function save() {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      await updateDebtProgress(debt.id, { original_principal: principal, emis_paid: paid });
      setEditing(false); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save progress."); }
    finally { setBusy(false); }
  }
  function edit(nextPaid = debt.emis_paid) {
    setPrincipal(String(debt.original_principal ?? "")); setPaid(String(nextPaid)); setError(null); setEditing(true);
  }

  return <section aria-label={`EMI progress for ${debt.name}`} className="rounded-md border border-line-faint bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">EMI progress</h3>
      {progress && !editing && <div className="flex items-center gap-2">
        <button type="button" onClick={() => edit()} className="focus-ring rounded px-2 py-1 text-xs text-ink-500 hover:bg-canvas">Edit progress</button>
        {progress.remainingInstallments > 0 && <button type="button" onClick={() => edit(debt.emis_paid + 1)} className="focus-ring inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-xs"><Plus className="size-3" /> Record an EMI</button>}
      </div>}
    </div>
    {editing && <form onSubmit={e => { e.preventDefault(); void save(); }} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label className="grid gap-1 text-xs text-ink-500">Original loan amount (₹)<input required type="number" min="0.01" max="9999999999.99" step="0.01" value={principal} disabled={busy} onChange={e => setPrincipal(e.target.value)} placeholder="Amount borrowed at the start" className="focus-ring min-w-0 rounded border border-line px-3 py-2 text-sm" /></label>
      <label className="grid gap-1 text-xs text-ink-500">EMIs already paid<input required type="number" min="0" max={progress?.totalInstallments ?? 1200} step="1" value={paid} disabled={busy} onChange={e => setPaid(e.target.value)} className="focus-ring min-w-0 rounded border border-line px-3 py-2 text-sm" /></label>
      <div className="flex gap-2"><button disabled={busy} className="focus-ring rounded bg-ink-900 px-3 py-2 text-xs text-white">{busy ? "Saving…" : "Save progress"}</button>{progress && <button type="button" disabled={busy} onClick={() => { setEditing(false); setError(null); }} className="focus-ring rounded border border-line px-3 py-2 text-xs">Cancel</button>}</div>
      <p className="text-xs text-ink-400 sm:col-span-3">Use the original amount borrowed, not today’s balance. Count only full, regular EMIs paid. Saving updates the estimated balance shown in your planner.</p>
    </form>}
    {error && <p role="alert" className="mt-2 text-xs text-danger-700">{error}</p>}
    {progress && <>
      <div className="mt-4 rounded-md bg-canvas p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium text-ink-700">
            {progress.remainingInstallments === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-brand-700"><Check className="size-4" aria-hidden /> All EMIs paid</span>
            ) : "Repayment progress"}
          </span>
          <span className="font-semibold tabular-nums text-brand-700">
            {Math.floor(progress.paidInstallments / progress.totalInstallments * 100)}% complete
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`EMIs paid for ${debt.name}`}
          aria-valuemin={0}
          aria-valuemax={progress.totalInstallments}
          aria-valuenow={progress.paidInstallments}
          aria-valuetext={`${progress.paidInstallments} of ${progress.totalInstallments} EMIs paid; ${progress.remainingInstallments} pending`}
          className="h-3 overflow-hidden rounded-full bg-line"
        >
          <div
            className="h-full rounded-full bg-brand-700 transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${progress.paidInstallments / progress.totalInstallments * 100}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <span className="text-brand-700"><strong>{progress.paidInstallments}</strong> paid <span className="text-ink-500">of {progress.totalInstallments} estimated EMIs</span></span>
          <span className="text-ink-500"><strong>{progress.remainingInstallments}</strong> pending</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 lg:grid-cols-4">
        <Figure label="Paid so far" value={progress.totalPaid} note={`Principal: ${formatDailyCurrency(progress.principalPaid)}`} />
        <Figure label="Interest already paid" value={progress.interestPaid} />
        <Figure label="Balance remaining" value={progress.remainingBalance} note="Estimated principal" />
        <Figure label="Interest you could save" value={progress.remainingInterest} note="If you repay the balance now" highlight />
      </dl>
      <p className="mt-4 text-[11px] leading-5 text-ink-400">Estimates use a fixed {debt.interest_rate}% annual rate and regular {formatDailyCurrency(debt.monthly_emi)} monthly payments on a reducing balance. Final EMI may be smaller. Excludes fees, rate changes, missed payments and previous prepayments; check your lender’s payoff quote. EMI counts are calculated from these inputs, not the optional tenure field.</p>
    </>}
  </section>;
}

function Figure({ label, value, note, highlight = false }: { label: string; value: number; note?: string; highlight?: boolean }) {
  return <div className="min-w-0"><dt className="text-xs text-ink-500">{label}</dt><dd className={`mt-1 break-words text-base font-semibold tabular-nums ${highlight ? "text-brand-700" : "text-ink-900"}`}>{formatDailyCurrency(value)}</dd>{note && <p className="mt-1 text-[11px] text-ink-400">{note}</p>}</div>;
}
