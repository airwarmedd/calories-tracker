"use client";

import { Pencil, Trash2, Clock } from "lucide-react";
import type { LogEntry, Meal } from "@/lib/nutrition";
import { MEALS } from "@/lib/nutrition";

export default function EntryList({
  entries,
  onEdit,
  onDelete,
}: {
  entries: LogEntry[];
  onEdit?: (e: LogEntry) => void;
  onDelete?: (e: LogEntry) => void;
}) {
  const byMeal = (m: Meal) => entries.filter((e) => e.meal === m);

  return (
    <div className="flex flex-col gap-5">
      {MEALS.map((m) => {
        const rows = byMeal(m);
        if (rows.length === 0) return null;
        const kcal = rows.reduce((s, r) => s + r.calories, 0);
        return (
          <div key={m}>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">{m}</h3>
              <span className="num text-xs text-[var(--muted)]">{kcal} kcal</span>
            </div>
            <div className="card divide-y overflow-hidden">
              {rows.map((e) => (
                <div key={e.id} className="group flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{e.name}</span>
                      {e.servings !== 1 && (
                        <span className="num shrink-0 rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
                          ×{e.servings}
                        </span>
                      )}
                    </div>
                    <div className="num mt-0.5 flex items-center gap-2 text-xs text-[var(--muted)]">
                      <span>{e.calories} kcal</span>
                      <span>·</span>
                      <span>{e.protein}g protein</span>
                      <span>·</span>
                      <span>{e.fibre}g fibre</span>
                      {e.eaten_at && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-0.5">
                            <Clock size={11} /> {e.eaten_at}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {(onEdit || onDelete) && (
                    <div className="flex shrink-0 items-center gap-1">
                      {onEdit && (
                        <button onClick={() => onEdit(e)} aria-label="Edit" className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]">
                          <Pencil size={15} />
                        </button>
                      )}
                      {onDelete && (
                        <button onClick={() => onDelete(e)} aria-label="Delete" className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--danger)]">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
