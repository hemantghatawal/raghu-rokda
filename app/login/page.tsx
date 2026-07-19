import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LockKeyhole, Mail } from "lucide-react";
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
  searchParams: Promise<{ message?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/");
  }

  const { message } = await searchParams;

  return (
    <main className="min-h-screen bg-canvas px-5 py-12 text-ink-900">
      <section className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-md flex-col items-center justify-center">
        <div className="mb-6 flex items-center gap-2">
          <span
            aria-hidden
            className="inline-flex size-8 items-center justify-center rounded-md bg-ink-900 text-sm font-semibold text-white"
          >
            ₹₹
          </span>
          <span className="text-lg font-medium">Raghu Rokda</span>
        </div>

        <div className="w-full rounded-lg border border-line bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h1 className="text-xl font-semibold">Welcome back</h1>
            <p className="mt-1 text-sm text-ink-400">Sign in to continue to your planner.</p>
          </div>

          {message ? (
            <div className="mb-4 rounded-md border border-line bg-canvas p-3 text-sm text-ink-700">
              {message}
            </div>
          ) : null}

          <form action={signInWithPassword} className="grid gap-3">
            <label className="grid gap-1 text-xs font-medium uppercase tracking-wide text-ink-400">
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
            <label className="grid gap-1 text-xs font-medium uppercase tracking-wide text-ink-400">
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
            <button className="focus-ring mt-1 rounded-md bg-ink-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-ink-700">
              Sign in
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-ink-300">
            <span className="h-px flex-1 bg-line-faint" />
            or
            <span className="h-px flex-1 bg-line-faint" />
          </div>

          <form action={signInWithGoogle}>
            <button
              type="submit"
              className="focus-ring group relative flex min-h-11 w-full items-center justify-center rounded-lg border border-[#dadce0] bg-white px-12 py-2.5 text-sm font-semibold text-ink-700 shadow-sm transition-all duration-150 hover:border-ink-300 hover:bg-[#f8fafd] hover:text-ink-900 hover:shadow-md active:translate-y-px active:shadow-sm"
            >
              <span className="absolute left-4 inline-flex size-7 items-center justify-center rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)] transition-transform group-hover:scale-105">
                <GoogleMark />
              </span>
              Continue with Google
            </button>
          </form>

          <details className="mt-5 border-t border-line-faint pt-4 text-sm">
            <summary className="cursor-pointer text-ink-400 hover:text-ink-700">
              Create a new account
            </summary>
            <form action={signUpWithPassword} className="mt-3 grid gap-2">
              <input
                className="focus-ring rounded-md border border-line px-3 py-2.5 text-sm"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
              <input
                className="focus-ring rounded-md border border-line px-3 py-2.5 text-sm"
                name="password"
                type="password"
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button className="focus-ring rounded-md border border-line px-4 py-2.5 text-sm font-medium hover:bg-canvas">
                Create account
              </button>
            </form>
          </details>
        </div>
      </section>
    </main>
  );
}
