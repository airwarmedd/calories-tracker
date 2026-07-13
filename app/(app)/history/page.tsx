"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Copy, Check } from "lucide-react";
import type { Food, LogEntry } from "@/lib/nutrition";
import { sumTotals, prettyDate, localISO, todayISO, round } from "@/lib/nutrition";
import { getLogsRange, getFoods, duplicateDay, deleteLog } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import EntryList from "@/components/EntryList";
import EntrySheet from "@/components/EntrySheet";

export default function History() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ date: string; editing: LogEntry | null } | null>(null);

  const from = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 120);
    return localISO(d);
  }, []);

  const load = useCallback(async () => {
    const [l, f] = await Promise.all([getLogsRange(from, todayISO()), getFoods()]);
    setLogs(l);
    setFoods(f);
    setLoading(false);
  }, [from]);

  useEffect(() => {
    load();
  }, [load]);

  const days = useMemo(() => {
    const map = new Map<string, LogEntry[]>();
    for (const l of logs) {
      if (filter && l.log_date !== filter) continue;
      const arr = map.get(l.log_date) ?? [];
      arr.push(l);
      map.set(l.log_date, arr);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [logs, filter]);

  async function dup(date: string) {
    await duplicateDay(date, todayISO());
    setCopied(date);
    setTimeout(() => setCopied(null), 1600);
    load();
  }

  async function remove(e: LogEntry) {
    setLogs((cur) => cur.filter((x) => x.id !== e.id));
    await deleteLog(e.id);
  }

  return (
    <div>
      <PageHeader title="History" subtitle="Every day you've logged, kept for good." />

      <div className="mb-4 flex items-center gap-2">
        <input
          type="date"
          value={filter}
          max={todayISO()}
          onChange={(e) => setFilter(e.target.value)}
          className="num rounded-xl border bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
        {filter && (
          <button onClick={() => setFilter("")} className="text-sm text-[var(--muted)] hover:text-[var(--ink)]">
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => <div key={i} className="card h-16 animate-pulse" />)}
        </div>
      ) : days.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <p className="font-medium">No days here yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Log a meal on the Today tab and it shows up here.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {days.map(([date, entries]) => {
            const t = sumTotals(entries);
            const isOpen = open === date;
            return (
              <div key={date} className="card overflow-hidden">
                <div className="flex items-center">
                  <button
                    onClick={() => setOpen(isOpen ? null : date)}
                    className="flex flex-1 items-center justify-between px-4 py-3.5 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <ChevronDown
                        size={16}
                        className="text-[var(--muted)] transition-transform"
                        style={{ transform: isOpen ? "rotate(180deg)" : "none" }}
                      />
                      <span className="font-medium">{prettyDate(date)}</span>
                    </div>
                    <span className="num text-sm text-[var(--muted)]">
                      {round(t.calories)} kcal · {round(t.protein, 1)}g P
                    </span>
                  </button>
                  <button
                    onClick={() => dup(date)}
                    aria-label="Duplicate to today"
                    className="mr-2 flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  >
                    {copied === date ? <Check size={14} className="text-[var(--accent)]" /> : <Copy size={14} />}
                    {copied === date ? "Copied" : "Copy to today"}
                  </button>
                </div>
                {isOpen && (
                  <div className="border-t px-3 py-3">
                    <EntryList
                      entries={entries}
                      onEdit={(e) => setSheet({ date, editing: e })}
                      onDelete={remove}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {sheet && (
        <EntrySheet
          date={sheet.date}
          foods={foods}
          editing={sheet.editing}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            load();
          }}
        />
      )}
    </div>
  );
}
