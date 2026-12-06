"use client";

import { Fragment, useState, useTransition } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowRightLeft, ChevronDown, GripVertical, Plus, Save, Trash2, X } from "lucide-react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { deleteItem, transferPlannerItem } from "@/app/actions/planner";
import { formatCurrency } from "@/lib/finance";
import type { ForecastEntry, PlannerKind } from "@/lib/types";
import type { CreateAction, SectionConfigContext, TableHeader } from "./types";

type SectionItem = { id: string; amount: number };

type PlannerSectionProps<T extends SectionItem> = {
  kind: PlannerKind;
  title: string;
  items: T[];
  headers: TableHeader[];
  onItemsChange: (items: T[]) => void;
  createAction: CreateAction;
  renderNewCells: (formId: string, ctx: SectionConfigContext) => ReactNode[];
  renderCells: (item: T, ctx: { forecast?: ForecastEntry } & SectionConfigContext) => ReactNode[];
  /** When set, each row can expand to show this detail panel beneath it. */
  renderDetail?: (item: T, ctx: SectionConfigContext) => ReactNode;
  forecastById: Map<string, ForecastEntry> | null;
  sectionContext: SectionConfigContext;
  /** Replaces the item count in the top-right of the section title. */
  headerRight?: ReactNode;
  /** Rendered below the table, inside the section card. */
  footerNote?: ReactNode;
};

export function PlannerSection<T extends SectionItem>({
  kind,
  title,
  items,
  headers,
  onItemsChange,
  createAction,
  renderNewCells,
  renderCells,
  renderDetail,
  forecastById,
  sectionContext,
  headerRight,
  footerNote
}: PlannerSectionProps<T>) {
  const [isAdding, setIsAdding] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isTransferring, startTransfer] = useTransition();
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const formId = `new-${kind}-item-form`;
  const dragEnabled = items.length > 1;
  const amountColumnIndex = headers.findIndex((header) => header.label === "Amount");
  const amountTotal = items.reduce((sum, item) => sum + item.amount, 0);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    onItemsChange(arrayMove(items, oldIndex, newIndex));
  }

  function handleTransfer(id: string) {
    if (kind === "budget" || isTransferring) return;
    setTransferError(null);
    setTransferNotice(null);
    startTransfer(async () => {
      try {
        await transferPlannerItem(kind, id);
        setExpandedId(null);
        setTransferNotice(`Moved to ${kind === "debt" ? "Wishlist" : "Debt"}. Extra details have been preserved.`);
      } catch (error) {
        setTransferError(error instanceof Error ? error.message : "Could not move item.");
      }
    });
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setIsSaving(true);

    const form = event.currentTarget;
    try {
      await createAction(new FormData(form));
      form.reset();
      setIsAdding(false);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not save item.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="rr-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-faint p-4">
        <h2 className="rr-display text-2xl font-semibold">{title}</h2>
        {headerRight ?? (
          <p className="text-sm text-ink-400">
            {items.length} item{items.length === 1 ? "" : "s"}
          </p>
        )}
      </div>

      {!items.length && !isAdding && (
        <p className="px-4 py-4 text-sm text-ink-500">
          {kind === "budget" ? "Add a regular cost to start your monthly budget." : kind === "debt" ? "Add a debt to track your balance and repayments." : "Add something you’re saving for."}
        </p>
      )}
      <p className="px-4 py-2 text-xs text-ink-500 lg:hidden">Swipe the table to see more columns.</p>
      {transferError && <p role="alert" className="px-4 py-2 text-sm text-danger-700">{transferError}</p>}
      {transferNotice && <p role="status" className="px-4 py-2 text-sm text-brand-700">{transferNotice}</p>}

      {isAdding ? <form id={formId} onSubmit={handleCreateSubmit} /> : null}

      <DndContext
        id={`dnd-${kind}`}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={() => setExpandedId(null)}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
          <div className="rr-table-scroll" tabIndex={0} role="region" aria-label={`${title} table`}>
            <table className="w-full min-w-[820px] table-fixed border-separate border-spacing-0 rr-planner-table text-sm">
              <colgroup>
                <col style={{ width: 52 }} />
                {headers.map((header) => (
                  <col key={header.label} style={{ width: header.width }} />
                ))}
                <col style={{ width: kind === "budget" ? 40 : renderDetail ? 144 : 100 }} />
              </colgroup>
              <thead className="bg-white text-[13px] font-normal text-ink-400">
                <tr className="h-10 border-b border-line-faint">
                  <th className="w-13 px-1 py-2" aria-label="Reorder" />
                  {headers.map((header) => (
                    <th
                      key={header.label}
                      className={`border-r border-line-faint px-3 py-2 font-normal last:border-r-0 ${
                        header.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span className="text-[#a29d98]">{header.icon}</span>
                        {header.label}
                      </span>
                    </th>
                  ))}
                  <th className="w-10 px-2 py-2" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <Fragment key={item.id}>
                    <SortableRow
                      id={item.id}
                      kind={kind}
                      dragEnabled={dragEnabled && !isTransferring}
                      isTransferring={isTransferring}
                      onTransfer={kind === "budget" ? undefined : () => handleTransfer(item.id)}
                      headers={headers}
                      cells={renderCells(item, {
                        ...sectionContext,
                        forecast: forecastById?.get(item.id)
                      })}
                      expandable={Boolean(renderDetail)}
                      expanded={expandedId === item.id}
                      onToggleExpand={() =>
                        setExpandedId((current) => (current === item.id ? null : item.id))
                      }
                    />
                    {renderDetail && expandedId === item.id ? (
                      <tr className="border-b border-line-soft bg-canvas">
                        <td colSpan={headers.length + 2} className="p-0">
                          <div className="rr-table-detail p-3 sm:p-4">{renderDetail(item, sectionContext)}</div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
                {isAdding ? (
                  <NewItemEditRow
                    cells={renderNewCells(formId, sectionContext)}
                    error={submitError}
                    formId={formId}
                    isSaving={isSaving}
                    onCancel={() => setIsAdding(false)}
                  />
                ) : (
                  <NewItemButtonRow
                    columnCount={headers.length}
                    onClick={() => {
                      setSubmitError(null);
                      setIsAdding(true);
                    }}
                  />
                )}
              </tbody>
              {items.length > 0 && amountColumnIndex >= 0 ? (
                <tfoot>
                  <tr className="h-11 border-t border-line-faint bg-canvas font-medium">
                    <td className="px-2 py-2" />
                    {headers.map((header, index) => (
                      <td
                        key={header.label}
                        className={`border-r border-line-soft px-3 py-2 align-middle last:border-r-0 ${
                          header.align === "right" ? "text-right" : ""
                        }`}
                      >
                        {index === amountColumnIndex ? (
                          <span className="tabular-nums text-ink-900">
                            {formatCurrency(amountTotal)}
                          </span>
                        ) : null}
                      </td>
                    ))}
                    <td className="px-2 py-2" />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </SortableContext>
      </DndContext>

      {footerNote}
    </section>
  );
}

function SortableRow({
  id,
  kind,
  dragEnabled,
  headers,
  cells,
  expandable = false,
  expanded = false,
  isTransferring,
  onTransfer,
  onToggleExpand
}: {
  id: string;
  kind: PlannerKind;
  dragEnabled: boolean;
  headers: TableHeader[];
  cells: ReactNode[];
  expandable?: boolean;
  expanded?: boolean;
  isTransferring: boolean;
  onTransfer?: () => void;
  onToggleExpand?: () => void;
}) {
  const [, startTransition] = useTransition();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: !dragEnabled
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`rr-planner-row group h-11 [&>td]:border-b [&>td]:border-line-soft bg-white last:border-b-0 hover:bg-row-hover ${
        isDragging ? "shadow-lg" : ""
      }`}
    >
      <td className="px-1 py-0 align-middle">
        {dragEnabled ? (
          <button
            type="button"
            ref={setActivatorNodeRef}
            className="focus-ring grid size-11 touch-none select-none place-items-center cursor-grab rounded text-ink-400 hover:bg-canvas hover:text-ink-700 active:cursor-grabbing"
            aria-label="Drag to reorder"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        ) : null}
      </td>
      {cells.map((cell, index) => (
        <td
          key={index}
          className={`max-w-[340px] border-r border-line-soft px-3 py-2 align-middle last:border-r-0 ${
            headers[index]?.align === "right" ? "text-right" : ""
          }`}
        >
          {cell}
        </td>
      ))}
      <td className="px-2 py-2 align-middle">
        <div className="flex items-center justify-end gap-0.5">
          {onTransfer && (
            <button
              type="button"
              disabled={isTransferring}
              onClick={onTransfer}
              aria-label={kind === "debt" ? "Move to Wishlist" : "Move to Debt"}
              title={kind === "debt" ? "Move to Wishlist (loan details preserved)" : "Move to Debt (saved loan details restored)"}
              className="focus-ring grid size-11 shrink-0 place-items-center rounded text-ink-500 hover:bg-canvas hover:text-ink-900 disabled:opacity-40"
            >
              <ArrowRightLeft className="size-4" aria-hidden />
            </button>
          )}
          {expandable ? (
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? "Hide loan details" : "Show loan details"}
              aria-expanded={expanded}
              className="focus-ring rounded p-1 text-ink-300 hover:bg-canvas hover:text-ink-700"
            >
              <ChevronDown
                className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          ) : null}
          <button
            type="button"
            disabled={isTransferring}
            onClick={() => startTransition(() => deleteItem(kind, id))}
            className="focus-ring rounded p-1 text-ink-300 sm:opacity-0 transition-opacity hover:bg-danger-50 hover:text-danger-700 focus-visible:opacity-100 group-hover:opacity-100"
            aria-label="Delete item"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

function NewItemButtonRow({ columnCount, onClick }: { columnCount: number; onClick: () => void }) {
  return (
    <tr className="h-11 border-b border-line-soft bg-white hover:bg-row-hover">
      <td colSpan={columnCount + 2} className="px-3 py-2">
        <button
          type="button"
          onClick={onClick}
          className="focus-ring inline-flex items-center gap-2 rounded px-2 py-1 text-sm text-ink-300 hover:text-ink-700"
        >
          <Plus className="size-4" />
          New
        </button>
      </td>
    </tr>
  );
}

function NewItemEditRow({
  cells,
  error,
  formId,
  isSaving,
  onCancel
}: {
  cells: ReactNode[];
  error: string | null;
  formId: string;
  isSaving: boolean;
  onCancel: () => void;
}) {
  return (
    <>
      <tr className="h-11 border-b border-line-soft bg-white">
        <td className="px-2 py-2 align-middle text-ink-100">
          <Plus className="mx-auto size-4" />
        </td>
        {cells.map((cell, index) => (
          <td
            key={index}
            className="max-w-[340px] border-r border-line-soft p-0 align-middle last:border-r-0"
          >
            {cell}
          </td>
        ))}
        <td className="px-2 py-2 align-middle">
          <div className="flex items-center justify-end gap-1">
            <button
              type="submit"
              form={formId}
              disabled={isSaving}
              className="focus-ring rounded p-1.5 text-teal-700 hover:bg-brand-50 disabled:opacity-50"
              aria-label="Save new item"
            >
              <Save className="size-4" />
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="focus-ring rounded p-1.5 text-[#8a8580] hover:bg-[#f3f2ef] disabled:opacity-50"
              aria-label="Cancel new item"
            >
              <X className="size-4" />
            </button>
          </div>
        </td>
      </tr>
      {error ? (
        <tr className="border-b border-line-soft bg-danger-50">
          <td />
          <td colSpan={cells.length + 1} className="px-4 py-2 text-sm text-danger-700">
            {error}
          </td>
        </tr>
      ) : null}
    </>
  );
}
