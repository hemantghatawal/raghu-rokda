import type { ReactNode } from "react";
import Link from "next/link";
import { Quote, RefreshCw } from "lucide-react";
import { BrandLink } from "@/components/brand-link";
import { HeaderProfile } from "@/components/header-profile";

type AppShellProps = {
  children: ReactNode;
  userEmail?: string;
  salaryDay?: number;
  monthlySalary?: number;
  workingDaysPerMonth?: number;
  workingHoursPerDay?: number;
};

export function AppShell({
  children,
  userEmail,
  salaryDay = 1,
  monthlySalary,
  workingDaysPerMonth,
  workingHoursPerDay
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink-900">
      <header className="sticky top-0 z-20 border-b border-line-faint bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <BrandLink />
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/quotes"
              className="focus-ring rr-secondary !px-3"
            >
              <Quote className="size-4" />
              <span>Quotes</span>
            </Link>
            {userEmail ? (
              <HeaderProfile
                userEmail={userEmail}
                salaryDay={salaryDay}
                monthlySalary={monthlySalary ?? 0}
                workingDaysPerMonth={workingDaysPerMonth ?? 22}
                workingHoursPerDay={workingHoursPerDay ?? 8}
              />
            ) : (
              <Link
                href="/login"
                className="focus-ring rr-primary"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

export function DashboardLoadError({ message }: { message: string }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rr-surface p-6 sm:p-8">
        <h1 className="rr-display text-3xl font-semibold">Couldn’t load your planner</h1>
        <p className="mt-3 text-sm text-ink-500">Try opening the planner again.</p>
        <Link href="/" className="focus-ring rr-primary mt-5"><RefreshCw className="size-4" aria-hidden /> Open planner</Link>
        <details className="mt-4 text-sm text-ink-500">
          <summary className="focus-ring cursor-pointer rounded">Technical details</summary>
          <p className="mt-2 break-words">{message}</p>
        </details>
      </div>
    </section>
  );
}
