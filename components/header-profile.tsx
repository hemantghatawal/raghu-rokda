"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { LogOut, Save, UserRound } from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { updateSalary } from "@/app/actions/planner";
import { calculateWorkdayEarnings, formatCurrency } from "@/lib/finance";

type HeaderProfileProps = {
  userEmail: string;
  salaryDay: number;
  monthlySalary: number;
  workingDaysPerMonth: number;
  workingHoursPerDay: number;
};

export function HeaderProfile({
  userEmail,
  salaryDay = 1,
  monthlySalary,
  workingDaysPerMonth,
  workingHoursPerDay
}: HeaderProfileProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [salaryDayDraft, setSalaryDayDraft] = useState(String(salaryDay));
  const [salaryDraft, setSalaryDraft] = useState(String(monthlySalary));
  const [daysDraft, setDaysDraft] = useState(String(workingDaysPerMonth));
  const [hoursDraft, setHoursDraft] = useState(String(workingHoursPerDay));
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"saved" | "error" | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const initial = userEmail.charAt(0).toUpperCase() || "U";
  const parsedSalary = Number(salaryDraft);
  const parsedDays = Number(daysDraft);
  const parsedHours = Number(hoursDraft);
  const monthlyWorkHours = parsedDays * parsedHours;
  const { hourlyRate } = calculateWorkdayEarnings(parsedSalary, parsedDays, parsedHours);

  useEffect(() => {
    setSalaryDayDraft(String(salaryDay));
    setSalaryDraft(String(monthlySalary));
    setDaysDraft(String(workingDaysPerMonth));
    setHoursDraft(String(workingHoursPerDay));
  }, [salaryDay, monthlySalary, workingDaysPerMonth, workingHoursPerDay]);

  useEffect(() => {
    if (!isOpen) return;
    function handleClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        ref={triggerRef}
        aria-controls={isOpen ? "profile-settings" : undefined}
        aria-expanded={isOpen}
        className="focus-ring flex size-10 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white hover:bg-ink-700"
        aria-label="Profile settings"
      >
        {initial}
      </button>

      {isOpen ? (
        <div
          id="profile-settings"
          role="region"
          aria-label="Profile settings"
          className="absolute right-0 z-30 mt-2 max-h-[calc(100dvh-5rem)] w-[min(21rem,calc(100vw-2rem))] overflow-auto rounded-xl border border-line bg-white p-4 shadow-lg"
        >
          <div className="flex items-center gap-2 border-b border-line-faint pb-3 text-sm">
            <UserRound className="size-4 shrink-0 text-brand-700" aria-hidden />
            <span className="truncate text-ink-700" title={userEmail}>
              {userEmail}
            </span>
          </div>

          <form action={(formData) => {
            setStatus(null);
            startTransition(async () => {
              try { await updateSalary(formData); setStatus("saved"); }
              catch { setStatus("error"); }
            });
          }} onChange={() => setStatus(null)} className="grid gap-3 pt-3">
            <label className="grid gap-1 text-sm font-semibold text-ink-700">
              Monthly salary
              <input
                className="focus-ring rounded-md border border-line px-3 py-2 text-sm"
                name="monthly_salary"
                type="number"
                min="0"
                step="0.01"
                required
                value={salaryDraft}
                onChange={(event) => setSalaryDraft(event.target.value)}
              />
            </label>
            <label className="grid gap-1 text-xs text-ink-500">
              Salary day of month
              <input name="salary_day" type="number" min="1" max="31" step="1" required value={salaryDayDraft} onChange={event => setSalaryDayDraft(event.target.value)} className="focus-ring rounded-md border border-line px-3 py-2 text-sm" />
              <span>Budget resets on this day. Shorter months use their last day.</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-sm font-semibold text-ink-700">
                Days/month
                <input
                  className="focus-ring min-w-0 rounded-md border border-line px-3 py-2 text-sm"
                  name="working_days_per_month"
                  type="number"
                  min="1"
                  max="31"
                  step="1"
                  required
                  value={daysDraft}
                  onChange={(event) => setDaysDraft(event.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold text-ink-700">
                Hours/day
                <input
                  className="focus-ring min-w-0 rounded-md border border-line px-3 py-2 text-sm"
                  name="working_hours_per_day"
                  type="number"
                  min="0.25"
                  max="24"
                  step="0.25"
                  required
                  value={hoursDraft}
                  onChange={(event) => setHoursDraft(event.target.value)}
                />
              </label>
            </div>
            <div className="flex items-end justify-between gap-3 rounded-md bg-canvas px-3 py-2">
              <div>
                <p className="text-sm font-semibold text-ink-700">Hourly rate</p>
                <p className="mt-0.5 text-[11px] text-ink-300">
                  {Number.isFinite(monthlyWorkHours) && monthlyWorkHours > 0
                    ? `${monthlyWorkHours} hours/month`
                    : "Set days and hours"}
                </p>
              </div>
              <p className="text-sm font-semibold tabular-nums text-ink-700">
                {formatCurrency(hourlyRate)}/hour
              </p>
            </div>
            <button
              type="submit"
              disabled={pending}
              className="focus-ring rr-primary"
            >
              <Save className="size-4" />
              {pending ? "Saving…" : "Save settings"}
            </button>
            {status === "saved" && <p role="status" className="text-sm text-brand-700">Settings saved.</p>}
            {status === "error" && <p role="alert" className="text-sm text-danger-700">Couldn’t save your settings. Try again.</p>}
          </form>

          <form action={signOut} className="pt-3">
            <button
              type="submit"
              className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-md border border-line px-3 py-2 text-sm hover:bg-canvas"
            >
              <LogOut className="size-4" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
