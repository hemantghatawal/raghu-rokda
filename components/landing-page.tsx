import Link from "next/link";
import { ArrowRight, BookOpen, Gift, ReceiptIndianRupee, Wallet, List } from "lucide-react";
import { BrandLink } from "@/components/brand-link";
import { QUOTES } from "@/lib/quotes";

const features = [
  { name: "Expenses", icon: List, detail: "Log purchases, organize them by category, and see what you spent this salary cycle." },
  { name: "Monthly budget", icon: Wallet, detail: "Set aside money for your regular costs and see what’s left from each paycheck." },
  { name: "Debt management", icon: ReceiptIndianRupee, detail: "Track installments and estimate the interest you could save by paying early." },
  { name: "Wishlist", icon: Gift, detail: "Keep the things you’re saving for in view and see when you could afford them." }
];

function LedgerPreview() {
  return (
    <figure className="relative isolate overflow-hidden rounded-2xl bg-brand-900 p-5 text-white sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -right-3 -top-24 -z-10 select-none rr-display text-[18rem] leading-none text-white/5">₹</div>
      <div className="flex items-center justify-between gap-3 border-b border-white/20 pb-4">
        <span className="font-semibold">Monthly budget</span>
        <span className="rounded-full border border-white/25 px-2.5 py-1 text-xs text-white/85">Example</span>
      </div>
      <dl className="my-5 space-y-3.5 text-sm sm:text-base">
        <div className="flex justify-between gap-3"><dt className="text-white/80">Salary</dt><dd className="tabular-nums">₹50,000</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-white/80">Planned expenses</dt><dd className="tabular-nums">₹32,000</dd></div>
      </dl>
      <div className="border-t border-white/20 pt-4">
        <p className="text-sm text-white/80">Left to save</p>
        <p className="rr-display mt-1 text-4xl text-[#d7edc7] sm:text-5xl">₹18,000</p>
      </div>
      <div aria-hidden className="mt-6 flex h-2 overflow-hidden rounded-full bg-[#d7edc7]"><div className="w-[64%] bg-[#6eab8e]" /></div>
    </figure>
  );
}

export function LandingPage() {
  const featured = QUOTES.find((quote) => quote.theme === "from-books");

  return (
    <>
      <header className="border-b border-line-faint bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <BrandLink />
          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-4">
            <Link href="/quotes" className="focus-ring rounded-md px-2 py-2 text-sm font-semibold text-ink-700 hover:text-brand-700">Quotes</Link>
            <Link href="/login" className="focus-ring rr-secondary !px-3 sm:!px-4">Sign in</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-9 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16 lg:py-24">
          <div>
            <h1 className="rr-display max-w-[13ch] text-[clamp(2.65rem,6.4vw,5.75rem)] font-semibold leading-[1.02]">Know where your money goes.</h1>
            <p className="mt-5 max-w-[45ch] text-lg leading-7 text-ink-500">Track what you spend, plan around payday, and see how much you can put toward debt and the things you want.</p>
            <Link href="/login" className="focus-ring rr-primary mt-7">Start planning <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <LedgerPreview />
        </section>

        <section className="border-y border-line-faint bg-white">
          <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[0.65fr_1fr] lg:gap-20">
            <h2 className="rr-display max-w-[17ch] text-3xl font-semibold leading-tight sm:text-4xl">From today’s expenses to your next goal</h2>
            <div className="divide-y divide-line-faint border-y border-line-faint">
              {features.map(({ name, icon: Icon, detail }) => (
                <article key={name} className="grid grid-cols-[auto_1fr] items-start gap-4 py-4">
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon className="size-5" aria-hidden /></span>
                  <div><h3 className="font-semibold">{name}</h3><p className="mt-1 max-w-[58ch] text-sm leading-6 text-ink-500">{detail}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {featured && (
          <section className="mx-auto grid max-w-6xl items-center gap-7 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_auto]">
            <figure className="max-w-[58ch] border-l-2 border-brand-700 pl-5">
              <blockquote className="rr-display text-2xl leading-snug sm:text-3xl">“{featured.text}”</blockquote>
              <figcaption className="mt-3 text-sm text-ink-500">{featured.author}</figcaption>
            </figure>
            <Link href="/quotes" className="focus-ring rr-secondary w-fit"><BookOpen className="size-4" aria-hidden /> Browse money wisdom</Link>
          </section>
        )}
      </main>

      <footer className="border-t border-line-faint bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
          <BrandLink />
          <span className="text-sm text-ink-500">Personal finance in rupees</span>
        </div>
      </footer>
    </>
  );
}
