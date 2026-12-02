"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, Quote as QuoteIcon, Search, X } from "lucide-react";
import { toggleQuoteLike } from "@/app/actions/quotes";
import { QUOTES, QUOTE_THEMES, themeMeta, type QuoteTheme } from "@/lib/quotes";

type Filter = QuoteTheme | "all" | "liked";

type QuotesViewProps = {
  isAuthenticated: boolean;
  likeCounts: Record<string, number>;
  likedIds: string[];
};

export function QuotesView({ isAuthenticated, likeCounts, likedIds }: QuotesViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [likeError, setLikeError] = useState(false);
  const pendingLikes = useRef(new Set<string>());
  const [filter, setFilter] = useState<Filter>("all");
  const [liked, setLiked] = useState<Set<string>>(() => new Set(likedIds));
  const [counts, setCounts] = useState<Record<string, number>>(() => ({ ...likeCounts }));
  const [, startTransition] = useTransition();

  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return QUOTES.filter((quote) => {
      const inFilter = filter === "all" || (filter === "liked" ? liked.has(quote.id) : quote.theme === filter);
      return inFilter && (!term || [quote.text, quote.sanskrit, quote.author, quote.source]
        .some((field) => field?.toLocaleLowerCase().includes(term)));
    });
  }, [filter, liked, search]);

  function handleLike(id: string) {
    if (!isAuthenticated) {
      router.push("/login?next=/quotes");
      return;
    }
    if (pendingLikes.current.has(id)) return;
    pendingLikes.current.add(id);
    setLikeError(false);
    const wasLiked = liked.has(id);

    setLiked((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(id);
      else next.add(id);
      return next;
    });
    setCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] ?? 0) + (wasLiked ? -1 : 1))
    }));

    startTransition(() => {
      void toggleQuoteLike(id, !wasLiked).catch(() => {
        setLikeError(true);
        setLiked((prev) => {
          const next = new Set(prev);
          if (wasLiked) next.add(id);
          else next.delete(id);
          return next;
        });
        setCounts((prev) => ({
          ...prev,
          [id]: Math.max(0, (prev[id] ?? 0) + (wasLiked ? 1 : -1))
        }));
      }).finally(() => pendingLikes.current.delete(id));
    });
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-5 px-4 py-7 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="rr-display text-4xl font-semibold sm:text-5xl">Money wisdom</h1>
          <p className="mt-2 text-ink-500">Browse quotes on debt, saving, and financial freedom.</p>
        </div>
        <div className="flex w-full items-center gap-2 rounded-lg border border-line bg-white px-3 sm:w-72">
          <Search className="size-4 shrink-0 text-ink-400" aria-hidden />
          <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search quotes" placeholder="Search quotes or authors" type="search" className="focus-ring min-h-11 min-w-0 flex-1 rounded bg-transparent px-1 text-sm" />
        </div>
      </div>

      <div role="group" aria-label="Filter quotes" className="flex flex-wrap gap-2">
        <FilterChip
          label="All"
          count={QUOTES.length}
          active={filter === "all"}
          onClick={() => setFilter("all")}
        />
        {QUOTE_THEMES.map((theme) => (
          <FilterChip
            key={theme.id}
            label={theme.label}
            count={QUOTES.filter((quote) => quote.theme === theme.id).length}
            active={filter === theme.id}
            onClick={() => setFilter(theme.id)}
          />
        ))}
        {isAuthenticated ? (
          <FilterChip
            label="Liked"
            count={liked.size}
            active={filter === "liked"}
            onClick={() => setFilter("liked")}
          />
        ) : null}
      </div>

      {likeError && <p role="alert" className="text-sm text-danger-700">Couldn’t save your like. Try again.</p>}
      <p role="status" className="text-sm text-ink-500">{visible.length} {visible.length === 1 ? "quote" : "quotes"}</p>
      {visible.length === 0 ? (
        <div className="rr-surface p-8 text-center text-sm text-ink-500">
          {search.trim() ? "No quotes match your search in this view." : filter === "liked"
            ? "You haven't liked any quotes yet. Tap the heart on a quote to save it here."
            : "No quotes in this category yet."}
          {search.trim() && <button type="button" onClick={() => setSearch("")} className="focus-ring rr-secondary mx-auto mt-3 flex w-fit"><X className="size-4" aria-hidden /> Clear search</button>}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((quote) => {
            const meta = themeMeta(quote.theme);
            const isLiked = liked.has(quote.id);
            return (
              <article
                key={quote.id}
                className="rr-surface flex flex-col gap-4 p-5 sm:p-6"
              >
                <QuoteIcon className="size-6 text-brand-700" aria-hidden />
                {quote.sanskrit ? (
                  <div className="flex-1 space-y-2.5">
                    <p className="whitespace-pre-line text-[15px] font-medium leading-8 text-ink-900">
                      {quote.sanskrit}
                    </p>
                    <p className="border-t border-line-faint pt-2.5 text-sm leading-6 text-ink-500">
                      {quote.text}
                    </p>
                  </div>
                ) : (
                  <p className="rr-display flex-1 text-lg leading-relaxed text-ink-900">{quote.text}</p>
                )}
                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line-faint pt-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-700">{quote.author}</p>
                    {quote.source ? (
                      <p className="truncate text-xs text-ink-400">{quote.source}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLike(quote.id)}
                      aria-pressed={isLiked}
                      aria-label={isLiked ? "Unlike quote" : "Like quote"}
                      className="focus-ring inline-flex min-h-10 items-center gap-1 rounded px-2 text-sm hover:bg-canvas"
                    >
                      <Heart
                        className={`size-4 ${isLiked ? "text-rose-600" : "text-ink-300"}`}
                        fill={isLiked ? "currentColor" : "none"}
                        aria-hidden
                      />
                      <span className="tabular-nums text-ink-500">{counts[quote.id] ?? 0}</span>
                    </button>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-medium"
                      style={{ backgroundColor: meta.bg, color: meta.text }}
                    >
                      {meta.label}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`focus-ring inline-flex items-center gap-1.5 min-h-10 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
        active
          ? "border-brand-900 bg-brand-900 text-white"
          : "border-line bg-white text-ink-500 hover:bg-canvas hover:text-ink-900"
      }`}
    >
      {label}
      <span className={active ? "text-white/70" : "text-ink-300"}>{count}</span>
    </button>
  );
}
