"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { ArrowDown, Gift, List, ReceiptIndianRupee, Settings2, Wallet } from "lucide-react";
import { reorderItems } from "@/app/actions/planner";
import { PersonalNote } from "@/components/personal-note";
import { ExpenseTracker } from "@/components/expense-tracker";
import { ChatWidget, type AssistantMode } from "@/components/chat-widget";
import { DashboardSummary } from "@/components/planner-dashboard-parts/dashboard-summary";
import { CategoryManager } from "@/components/planner-dashboard-parts/category-manager";
import { PlannerSection } from "@/components/planner-dashboard-parts/planner-section";
import {
  budgetConfig,
  debtConfig,
  wishlistConfig
} from "@/components/planner-dashboard-parts/section-configs";
import { buildForecast, buildPlannerSummary, formatCurrency } from "@/lib/finance";
import type {
  DashboardBudgetItem,
  DashboardCategory,
  DashboardDebtItem,
  DashboardProfile,
  DashboardWishlistItem,
  PlannerKind,
  AssistantKind
} from "@/lib/types";

type DashboardProps = {
  expenses: import("@/lib/types").Expense[];
  profile: DashboardProfile;
  budgetItems: DashboardBudgetItem[];
  debtItems: DashboardDebtItem[];
  wishlistItems: DashboardWishlistItem[];
  categories: DashboardCategory[];
  budgetCategories: string[];
};

const TABS = [
  { kind: "expense" as const, label: "Expenses", icon: List },
  { kind: "budget" as const, label: "Monthly budget", icon: Wallet },
  { kind: "debt" as const, label: "Debt management", icon: ReceiptIndianRupee },
  { kind: "wishlist" as const, label: "Wishlist", icon: Gift }
];

function reorderReducer<T>(_prev: T[], next: T[]): T[] {
  return next;
}

function savingsTone(value: number) {
  if (value < 0) return "text-danger-700";
  if (value > 0) return "text-brand-700";
  return "text-ink-700";
}

/** Compact figure shown top-right of section titles. */
function HeaderMetricBadge({
  label,
  value,
  tone = savingsTone(value)
}: {
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className="shrink-0 text-right">
      <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
        {label}
      </p>
      <p className={`text-sm font-semibold tabular-nums ${tone}`}>
        {formatCurrency(value)}
      </p>
    </div>
  );
}

/** Savings summary shown below the Monthly Budget table. */
function SavingsFooter({
  salary,
  budgetTotal,
  value
}: {
  salary: number;
  budgetTotal: number;
  value: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line-faint bg-canvas px-4 py-3">
      <span className="text-sm text-ink-500">
        Monthly savings · {formatCurrency(salary)} salary − {formatCurrency(budgetTotal)} budget
      </span>
      <span className={`text-base font-semibold tabular-nums ${savingsTone(value)}`}>
        {formatCurrency(value)}
      </span>
    </div>
  );
}

export function PlannerDashboard({
  expenses,
  profile,
  budgetItems,
  debtItems,
  wishlistItems,
  categories,
  budgetCategories
}: DashboardProps) {
  const [assistantMode, setAssistantMode] = useState<AssistantMode>("closed");
  const [activeTab, setActiveTab] = useState<AssistantKind>("expense");
  const [isManagingCategories, setIsManagingCategories] = useState(false);
  const [, startTransition] = useTransition();

  const [budgetView, setBudgetOrder] = useOptimistic(
    budgetItems,
    reorderReducer<DashboardBudgetItem>
  );
  const [debtView, setDebtOrder] = useOptimistic(
    debtItems,
    reorderReducer<DashboardDebtItem>
  );
  const [wishlistView, setWishlistOrder] = useOptimistic(
    wishlistItems,
    reorderReducer<DashboardWishlistItem>
  );

  const forecast = useMemo(
    () =>
      buildForecast({
        monthlySalary: profile.monthly_salary,
        budgetItems: budgetView,
        debtItems: debtView,
        wishlistItems: wishlistView
      }),
    [budgetView, debtView, profile.monthly_salary, wishlistView]
  );

  const summary = useMemo(
    () =>
      buildPlannerSummary({
        monthlySalary: profile.monthly_salary,
        budgetItems: budgetView,
        debtItems: debtView,
        wishlistItems: wishlistView,
        forecast
      }),
    [budgetView, debtView, forecast, profile.monthly_salary, wishlistView]
  );

  const sectionContext = useMemo(
    () => ({
      categories,
      onManageCategories: () => setIsManagingCategories(true),
      monthlySavings: forecast.monthlySavings
    }),
    [categories, forecast.monthlySavings]
  );

  function commitReorder<T extends { id: string }>(
    kind: PlannerKind,
    apply: (items: T[]) => void,
    nextItems: T[]
  ) {
    startTransition(() => {
      apply(nextItems);
      reorderItems(
        kind,
        nextItems.map((item) => item.id)
      );
    });
  }

  const tabCounts: Record<AssistantKind, number> = {
    expense: expenses.length,
    budget: budgetView.length,
    debt: debtView.length,
    wishlist: wishlistView.length
  };
  const totalDebt = summary.totalDebt;

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-24 pt-6 sm:px-6 sm:pt-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="rr-display text-4xl font-semibold sm:text-5xl">Your planner</h1>
        <a href="#planner-sections" className="focus-ring inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm font-semibold text-brand-700">
          Jump to activity <ArrowDown className="size-3.5" aria-hidden />
        </a>
      </div>
      <DashboardSummary summary={summary} profile={profile} />
      <PersonalNote initialNote={profile.dashboard_note} />

      <div id="planner-sections" className="grid min-w-0 scroll-mt-20 gap-4">
        <div
          role="tablist"
          aria-label="Planner sections"
          className="grid grid-cols-2 gap-1 rounded-xl border border-line-faint bg-white p-1 sm:grid-cols-4"
          onKeyDown={(event) => {
            const current = TABS.findIndex(({ kind }) => kind === activeTab);
            const offsets = { ArrowRight: 1, ArrowLeft: -1 };
            const offset = offsets[event.key as keyof typeof offsets];
            const index = event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1
              : offset ? (current + offset + TABS.length) % TABS.length : null;
            if (index === null) return;
            event.preventDefault();
            const kind = TABS[index].kind;
            setActiveTab(kind);
            document.getElementById(`tab-${kind}`)?.focus();
          }}
        >
          {TABS.map(({ kind, label, icon: Icon }) => {
            const isActive = activeTab === kind;
            return (
              <button
                key={kind}
                role="tab"
                type="button"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                aria-controls={`panel-${kind}`}
                id={`tab-${kind}`}
                onClick={() => setActiveTab(kind)}
                className={`focus-ring flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg px-2 text-left text-sm font-semibold sm:gap-2 sm:px-3 ${
                  isActive ? "bg-brand-900 text-white" : "text-ink-500 hover:bg-brand-50 hover:text-ink-900"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 leading-tight">{label}</span>
                <span className={`ml-auto shrink-0 tabular-nums text-xs ${isActive ? "text-white/80" : "text-ink-400"}`}>{tabCounts[kind]}</span>
              </button>
            );
          })}
        </div>

        {TABS.filter(({ kind }) => kind !== activeTab).map(({ kind }) => (
          <div key={kind} role="tabpanel" id={`panel-${kind}`} aria-labelledby={`tab-${kind}`} hidden />
        ))}
        <div tabIndex={0} className="focus-ring min-w-0 rounded-xl" role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          {activeTab === "expense" ? (
            <ExpenseTracker onAddWithAI={() => setAssistantMode("add")} expenses={expenses} salaryDay={profile.salary_day} budgetItems={budgetView} categories={categories} onManageCategories={sectionContext.onManageCategories} />
          ) : activeTab === "budget" ? (
            <PlannerSection
              {...budgetConfig}
              items={budgetView}
              onItemsChange={(next) => commitReorder("budget", setBudgetOrder, next)}
              forecastById={null}
              sectionContext={sectionContext}
              headerRight={
                <button
                  type="button"
                  onClick={() => setIsManagingCategories(true)}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink-500 hover:bg-canvas hover:text-ink-800"
                >
                  <Settings2 className="size-3.5" aria-hidden />
                  Categories
                </button>
              }
              footerNote={
                <SavingsFooter
                  salary={profile.monthly_salary}
                  budgetTotal={forecast.budgetTotal}
                  value={forecast.monthlySavings}
                />
              }
            />
          ) : activeTab === "debt" ? (
            <PlannerSection
              {...debtConfig}
              items={debtView}
              onItemsChange={(next) => commitReorder("debt", setDebtOrder, next)}
              forecastById={forecast.debtForecastById}
              sectionContext={sectionContext}
              headerRight={
                <HeaderMetricBadge label="Monthly savings" value={forecast.monthlySavings} />
              }
            />
          ) : (
            <PlannerSection
              {...wishlistConfig}
              items={wishlistView}
              onItemsChange={(next) => commitReorder("wishlist", setWishlistOrder, next)}
              forecastById={forecast.wishlistForecastById}
              sectionContext={sectionContext}
              headerRight={
                <HeaderMetricBadge
                  label="Total debt"
                  value={totalDebt}
                  tone={totalDebt > 0 ? "text-danger-700" : "text-ink-700"}
                />
              }
            />
          )}
        </div>
      </div>

      <ChatWidget mode={assistantMode} onModeChange={setAssistantMode} activeTab={activeTab} budgetCategories={budgetCategories} paymentModes={[...new Set(expenses.map(item => item.payment_mode))]} />
      {isManagingCategories ? (
        <CategoryManager categories={categories} onClose={() => setIsManagingCategories(false)} />
      ) : null}
    </div>
  );
}
