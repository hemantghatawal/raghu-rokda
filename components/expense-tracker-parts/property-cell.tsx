"use client";

import { useRef, useState, type ReactNode } from "react";

/** Each cell retains a failed draft for correction; Escape cancels without writing. */
export function PropertyCell({ value, label, type = "text", list, children, onSave }: {
  value: string; label: string; type?: "text" | "number" | "date" | "notes";
  list?: string; children?: ReactNode; onSave: (value: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const cancelled = useRef(false);

  async function commit() {
    if (cancelled.current || inFlight.current) return;
    if (draft === value) { setEditing(false); return; }
    inFlight.current = true;
    setSaving(true); setError(null);
    try { await onSave(draft); setEditing(false); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save. Try again."); }
    finally { inFlight.current = false; setSaving(false); }
  }

  const control = {
    "aria-label": label,
    "aria-invalid": Boolean(error),
    value: draft,
    disabled: saving,
    autoFocus: true,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
    onBlur: () => void commit(),
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === "Escape") {
        e.preventDefault(); cancelled.current = true; setDraft(value); setEditing(false); setError(null);
      } else if (e.key === "Enter" && (type !== "notes" || e.metaKey || e.ctrlKey)) {
        e.preventDefault(); void commit();
      }
    },
    className: "w-full min-w-0 rounded-sm border border-brand-700 bg-white px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-200"
  };

  return <div className="relative min-h-10">
    {editing ? <>
      {type === "notes" ? <textarea {...control} rows={3} maxLength={500} /> : <input {...control} type={type} list={list} step={type === "number" ? "0.01" : undefined} min={type === "number" ? "0.01" : undefined} maxLength={type === "text" ? 120 : undefined} />}
      {error && <div role="alert" className="p-2 text-xs text-danger-700">{error}<button type="button" onMouseDown={e => e.preventDefault()} onClick={() => void commit()} className="ml-2 underline">Retry</button></div>}
    </> : <button type="button" aria-label={`Edit ${label}`} onClick={() => { cancelled.current = false; setDraft(value); setError(null); setEditing(true); }} className="focus-ring flex min-h-10 w-full items-center px-3 py-2 text-left hover:bg-black/[0.035]">
      {children ?? (value || <span className="text-ink-300">Empty</span>)}
    </button>}
    {saving && <span role="status" className="block px-2 text-[10px] text-ink-500">Saving…</span>}
  </div>;
}

export function PropertyTag({ value, neutral = false }: { value: string; neutral?: boolean }) {
  const tones = ["bg-orange-100 text-orange-900", "bg-blue-100 text-blue-900", "bg-green-100 text-green-900", "bg-purple-100 text-purple-900", "bg-rose-100 text-rose-900"];
  const hash = [...value].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return <span className={`max-w-full truncate rounded-sm px-1.5 py-0.5 text-xs ${neutral ? "bg-stone-100 text-stone-700" : tones[hash % tones.length]}`}>{value}</span>;
}
