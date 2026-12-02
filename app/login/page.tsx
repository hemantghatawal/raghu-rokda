import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { BrandLink } from "@/components/brand-link";
import { AuthSubmit } from "@/components/auth-submit";
import { safeRedirectPath } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/server";
import {
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword
} from "@/app/login/actions";

export const metadata: Metadata = {
  title: "Sign in — Raghu Rokda",
  description: "Sign in to Raghu Rokda.",
  robots: { index: false, follow: false }
};

function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 18 18" className="size-[18px] shrink-0">
      <path
        fill="#4285F4"
        d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.797 2.715v2.258h2.909c1.702-1.567 2.684-3.874 2.684-6.614Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.181l-2.91-2.258c-.805.54-1.835.859-3.046.859-2.344 0-4.328-1.585-5.037-3.714H.956v2.332A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.963 10.706A5.41 5.41 0 0 1 3.682 9c0-.592.102-1.168.281-1.706V4.962H.956A9 9 0 0 0 0 9c0 1.452.347 2.827.956 4.038l3.007-2.332Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.507.454 3.441 1.346l2.581-2.581C13.463.892 11.426 0 9 0A9 9 0 0 0 .956 4.962l3.007 2.332C4.672 5.165 6.656 3.58 9 3.58Z"
      />
    </svg>
  );
}

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ message?: string; next?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  const { message, next } = await searchParams;
  const returnPath = safeRedirectPath(next);
  if (user) redirect("/");

  return (
    <main className="mx-auto min-h-dvh max-w-6xl px-4 pb-10 pt-4 sm:px-6 sm:pt-6">
      <BrandLink />
      <div className="mt-8 grid items-start gap-7 lg:mt-14 lg:grid-cols-[1fr_0.8fr] lg:gap-12">
        <section className="order-2 rounded-2xl bg-brand-900 p-6 text-white sm:p-10 lg:order-1 lg:min-h-[31rem]">
          <h2 className="rr-display max-w-[13ch] text-3xl font-semibold leading-tight sm:text-5xl">Make a plan for your next payday.</h2>
          <p className="mt-4 max-w-[38ch] text-base leading-7 text-white/80">Pick up your budget, keep track of what you owe, and see what’s left to save.</p>
          <p className="mt-6 flex items-center gap-2 text-sm text-white/85 lg:mt-12"><ShieldCheck className="size-4" aria-hidden /> Your planner is private to your account.</p>
        </section>

        <section aria-labelledby="signin-title" className="rr-surface order-1 p-5 sm:p-7 lg:order-2">
          <div className="mb-5">
            <h1 id="signin-title" className="rr-display text-3xl font-semibold">Sign in</h1>
            <p className="mt-1 text-sm text-ink-400">Open your Raghu Rokda planner.</p>
          </div>

          {message ? (
            <div role="status" className="mb-4 rounded-md border border-line bg-canvas p-3 text-sm text-ink-700">
              {message}
            </div>
          ) : null}

          <form action={signInWithPassword} className="grid gap-3">
            <input type="hidden" name="next" value={returnPath} />
            <label className="grid gap-1 text-sm font-semibold text-ink-700">
              Email
              <span className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-300" />
                <input
                  className="focus-ring w-full rounded-md border border-line px-9 py-2.5 text-sm"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </span>
            </label>
            <label className="grid gap-1 text-sm font-semibold text-ink-700">
              Password
              <span className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-300" />
                <input
                  className="focus-ring w-full rounded-md border border-line px-9 py-2.5 text-sm"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  minLength={6}
                  required
                />
              </span>
            </label>
            <AuthSubmit label="Sign in" pendingLabel="Signing in…" className="rr-primary mt-1" />
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-ink-300">
            <span className="h-px flex-1 bg-line-faint" />
            or
            <span className="h-px flex-1 bg-line-faint" />
          </div>

          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={returnPath} />
            <AuthSubmit label="Continue with Google" pendingLabel="Opening Google…" className="rr-secondary w-full" icon={<GoogleMark />} />
          </form>

          <details className="mt-5 border-t border-line-faint pt-4 text-sm">
            <summary className="focus-ring cursor-pointer rounded py-1 font-semibold text-brand-700">
              Create a new account
            </summary>
            <form action={signUpWithPassword} className="mt-3 grid gap-2">
              <input type="hidden" name="next" value={returnPath} />
              <label htmlFor="signup-email" className="text-sm font-semibold">Email</label>
              <input
                className="focus-ring rounded-md border border-line px-3 py-2.5 text-sm"
                name="email"
                type="email"
                id="signup-email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
              <label htmlFor="signup-password" className="text-sm font-semibold">Password</label>
              <input
                id="signup-password"
                className="focus-ring rounded-md border border-line px-3 py-2.5 text-sm"
                name="password"
                type="password"
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <AuthSubmit label="Create account" pendingLabel="Creating account…" className="rr-secondary" />
            </form>
          </details>
        </section>
      </div>
    </main>
  );
}
