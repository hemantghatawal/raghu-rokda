"use client";

import { useRef, useState } from "react";
import { Check, NotebookPen } from "lucide-react";
import { savePersonalNote } from "@/app/actions/personal-note";

export function PersonalNote({ initialNote }: { initialNote: string }) {
  const [draft, setDraft] = useState(initialNote);
  const [saved, setSaved] = useState(initialNote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSaved, setHasSaved] = useState(false);
  const submitting = useRef(false);
  const dirty = draft !== saved;

  async function save() {
    if (!dirty || submitting.current) return;
    submitting.current = true;
    setBusy(true); setError(null);
    try { setSaved(await savePersonalNote(draft)); setHasSaved(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save. Please try again."); }
    finally { submitting.current = false; setBusy(false); }
  }

  return <section aria-labelledby="personal-note-title" className="rounded-md border border-line-faint bg-white px-4 py-3">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h2 id="personal-note-title" className="flex items-center gap-2 text-sm font-medium text-ink-700"><NotebookPen className="size-4 text-ink-400" aria-hidden /> Your space</h2>
      <span className="text-[11px] text-ink-400">A plan, a note, or words to live by</span>
    </div>
    <form onSubmit={event => { event.preventDefault(); void save(); }}>
      <textarea
        aria-label="Your personal plan, note or quote"
        aria-describedby="personal-note-hint"
        value={draft}
        onChange={event => { setDraft(event.target.value); setError(null); }}
        onKeyDown={event => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); void save(); }
        }}
        disabled={busy}
        maxLength={5000}
        rows={3}
        placeholder={'What are you working toward?\nWrite your plan, a reminder, or a quote that keeps you going…'}
        className="focus-ring block min-h-24 w-full resize-y rounded border border-transparent bg-transparent px-1 py-2 text-sm leading-6 text-ink-700 placeholder:text-ink-300 focus:border-line focus:bg-canvas/40"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span id="personal-note-hint" className="text-[11px] text-ink-400">Private to you · {draft.length.toLocaleString("en-IN")} / 5,000</span>
        <div className="flex items-center gap-3">
          <span role="status" className="text-xs text-ink-400">{busy ? "Saving…" : dirty ? "Unsaved changes" : hasSaved ? <span className="inline-flex items-center gap-1 text-brand-700"><Check className="size-3" aria-hidden /> Saved</span> : null}</span>
          <button type="submit" disabled={!dirty || busy} className="focus-ring rounded border border-line px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-canvas disabled:opacity-40">Save note</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-danger-700">{error} Your text is still here.</p>}
    </form>
  </section>;
}
