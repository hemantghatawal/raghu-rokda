"use client";

import { BrandLink } from "@/components/brand-link";
import { useEffect } from "react";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen bg-canvas px-5 py-12 text-ink-900">
      <div className="mx-auto mb-6 max-w-xl"><BrandLink /></div>
      <section className="rr-surface mx-auto max-w-xl p-6 sm:p-8">
        <h1 className="rr-display text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm leading-6 text-ink-500">
          Try loading the page again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="focus-ring rr-primary mt-5"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
