import Link from "next/link";

export function BrandLink() {
  return (
    <Link href="/" className="focus-ring inline-flex shrink-0 items-center gap-2.5 rounded-lg">
      <span aria-hidden className="grid size-9 place-items-center rounded-lg bg-brand-900 text-lg font-semibold text-white">₹</span>
      <span className="rr-display text-lg font-semibold text-ink-900">Raghu Rokda</span>
    </Link>
  );
}
