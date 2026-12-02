import {
  CalendarCheck,
  Gauge,
  PiggyBank,
  Tags
} from "lucide-react";
import type { ReactNode } from "react";
import type { DashboardProfile } from "@/lib/types";
import {
  calculateWorkdayEarnings,
  dailyPlanningAmount,
  formatDailyCurrency,
  formatCurrency,
  formatMonthYear,
  type BudgetCategorySummary,
  type PlannerSummary
} from "@/lib/finance";

function formatPercent(value: number | null) {
  if (value === null) return "—";
  return `${Math.round(value)}%`;
}

function signedCurrency(value: number) {
  if (value === 0) return formatCurrency(0);
  return `${value > 0 ? "+" : "-"}${formatCurrency(Math.abs(value))}`;
}

function savingsTone(value: number) {
  if (value < 0) return "text-danger-700";
  if (value > 0) return "text-brand-700";
  return "text-ink-700";
}

function categoryDetail(categories: BudgetCategorySummary[]) {
  const top = categories[0];
  if (!top) return "No budget items yet";
  return `${formatCurrency(top.amount)} · ${formatPercent(top.percentOfBudget)} of budget`;
}

export function DashboardSummary({ summary, profile }: { summary: PlannerSummary; profile: DashboardProfile }) {
  const { hourlyRate, dailyEarnings } = calculateWorkdayEarnings(
    profile.monthly_salary, profile.working_days_per_month, profile.working_hours_per_day
  );
  const savingsLabel =
    summary.monthlySavings >= 0
      ? `${signedCurrency(summary.monthlySavings)} left monthly`
      : `${signedCurrency(summary.monthlySavings)} over salary`;

  const debtDetail =
    summary.totalDebt === 0
      ? "No debts added"
      : summary.monthlyEmiTotal > 0
        ? `${formatCurrency(summary.monthlyEmiTotal)} EMI · ${formatPercent(summary.emiToSalaryPercent)} of salary`
        : "No monthly EMI set";

  const wishlistDetail =
    summary.activeWishlistCount === 0
      ? "No active wishlist items"
      : summary.nextWishlist?.targetDate
        ? `Next: ${summary.nextWishlist.name} by ${formatMonthYear(summary.nextWishlist.targetDate)}`
        : summary.monthlySavings <= 0
          ? "Needs positive monthly savings"
          : "Waiting on debt payoff first";

  return (
    <section aria-label="Planner summary" className="grid gap-3">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <SummaryCard
          icon={<PiggyBank className="size-4" />}
          label="Savings rate"
          value={formatPercent(summary.savingsRatePercent)}
          detail={savingsLabel}
          valueClassName={savingsTone(summary.monthlySavings)}
        />
        <SummaryCard
          icon={<Tags className="size-4" />}
          label="Top spend"
          value={summary.topBudgetCategories[0]?.category ?? "No category"}
          detail={categoryDetail(summary.topBudgetCategories)}
        />
        <SummaryCard
          icon={<Gauge className="size-4" />}
          label="Debt pressure"
          value={formatCurrency(summary.totalDebt)}
          detail={debtDetail}
          valueClassName={summary.totalDebt > 0 ? "text-danger-700" : "text-ink-700"}
        />
        <SummaryCard
          icon={<CalendarCheck className="size-4" />}
          label="Wishlist"
          value={
            summary.activeWishlistCount > 0
              ? formatCurrency(summary.activeWishlistTotal)
              : "No active wishes"
          }
          detail={wishlistDetail}
        />
      </div>
      <div className="rr-surface overflow-hidden">
        <dl className="grid grid-cols-3 divide-x divide-line-faint">
          <div className="min-w-0 px-2.5 py-3 sm:px-4">
            <dt className="text-xs font-medium text-ink-500">Daily earnings</dt>
            <dd className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="break-words text-base font-semibold tabular-nums sm:text-xl text-brand-700">
                {formatDailyCurrency(dailyEarnings)}
                <span className="ml-1 text-xs font-normal text-ink-400">/ workday</span>
              </span>
            </dd>
            <p className="mt-1 text-xs leading-5 text-ink-500">
              {formatDailyCurrency(hourlyRate)} / hour × {profile.working_hours_per_day} hours
              <span className="block text-ink-400">{profile.working_days_per_month} working days / month · From settings</span>
            </p>
            {profile.monthly_salary === 0 && <p className="mt-1 text-xs text-ink-400">Set your salary in profile settings to see your daily earnings.</p>}
          </div>
          <DailyAmount
            label="Daily EMI"
            monthlyAmount={summary.monthlyEmiTotal}
            emptyHint="Set monthly EMIs in Debt Management to see your daily average."
          />
          <DailyAmount
            label="Daily budget"
            monthlyAmount={summary.budgetTotal}
            emptyHint="Add items to Monthly Budget to see your daily average."
          />
        </dl>
        <p className="border-t border-line-faint bg-canvas px-4 py-2 text-[11px] leading-5 text-ink-500">
          Earnings are per working day. EMI and budget are monthly totals ÷ 30 calendar days, not daily payment schedules.
          EMIs already in your budget are included in both figures.
        </p>
      </div>
    </section>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  detail,
  valueClassName = "text-ink-900"
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  valueClassName?: string;
}) {
  return (
    <div className="rr-surface p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-500">{label}</p>
          <p className={`mt-1 break-words text-base font-semibold tabular-nums sm:text-lg ${valueClassName}`}>
            {value}
          </p>
        </div>
        <span className="hidden size-8 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700 min-[430px]:inline-flex">
          {icon}
        </span>
      </div>
      <p className="mt-2 text-sm leading-5 text-ink-500">{detail}</p>
    </div>
  );
}

function DailyAmount({ label, monthlyAmount, emptyHint }: {
  label: string;
  monthlyAmount: number;
  emptyHint: string;
}) {
  return (
    <div className="min-w-0 px-2.5 py-3 sm:px-4">
      <dt className="text-xs font-medium text-ink-500">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="break-words text-base font-semibold tabular-nums sm:text-xl text-ink-900">
          {formatDailyCurrency(dailyPlanningAmount(monthlyAmount))}
          <span className="ml-1 text-xs font-normal text-ink-400">/ day</span>
        </span>
        <span className="text-xs tabular-nums text-ink-500">
          {formatCurrency(monthlyAmount)} / month
        </span>
      </dd>
      {monthlyAmount === 0 && <p className="mt-1 text-xs leading-5 text-ink-400">{emptyHint}</p>}
    </div>
  );
}
