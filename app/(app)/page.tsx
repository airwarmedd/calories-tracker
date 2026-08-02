"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import type { Food, LogEntry, Profile } from "@/lib/nutrition";
import { sumTotals, calorieColor, proteinColor, fibreColor, todayISO, prettyDate, round } from "@/lib/nutrition";
import { getFoods, getLogs, getProfile, deleteLog } from "@/lib/data";
import { PageHeader, ProgressBar } from "@/components/ui";
import EntryList from "@/components/EntryList";
import EntrySheet from "@/components/EntrySheet";

export default function Dashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<{ open: boolean; editing: LogEntry | null }>({ open: false, editing: null });
  const date = todayISO();

  const load = useCallback(async () => {
    const [p, f, l] = await Promise.all([getProfile(), getFoods(), getLogs(date)]);
    setProfile(p);
    setFoods(f);
    setLogs(l);
    setLoading(false);
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const totals = sumTotals(logs);
  const calGoal = profile?.calorie_goal ?? 1350;
  const proGoal = profile?.protein_goal ?? 75;
  const fibGoal = profile?.fibre_goal ?? 30;
  const calLeft = round(calGoal - totals.calories);
  const proLeft = round(proGoal - totals.protein, 1);
  const fibLeft = round(fibGoal - totals.fibre, 1);
  const recentNames = [...new Set(logs.map((l) => l.name))];

  async function remove(e: LogEntry) {
    setLogs((cur) => cur.filter((x) => x.id !== e.id));
    await deleteLog(e.id);
  }

  return (
    <div>
      <PageHeader
        title={profile?.name ? `Hi, ${profile.name}` : "Today"}
        subtitle={prettyDate(date)}
      />

      {loading ? (
        <div className="card h-48 animate-pulse" />
      ) : (
        <>
          {/* Hero: calories + protein */}
          <div className="card rise grid grid-cols-1 gap-6 p-5 sm:grid-cols-2 sm:p-6">
            <StatBlock
              label="Calories"
              consumed={totals.calories}
              goal={calGoal}
              left={calLeft}
              unit="kcal"
              color={calorieColor(totals.calories, calGoal)}
            />
            <StatBlock
              label="Protein"
              consumed={round(totals.protein, 1)}
              goal={proGoal}
              left={proLeft}
              unit="g"
              color={proteinColor(totals.protein, proGoal)}
            />
            <div className="sm:col-span-2">
              <StatBlock
                label="Fibre"
                consumed={round(totals.fibre, 1)}
                goal={fibGoal}
                left={fibLeft}
                unit="g"
                color={fibreColor(totals.fibre, fibGoal)}
              />
            </div>
          </div>

          {/* Carbs + fat */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <MiniStat label="Carbs" value={round(totals.carbs, 1)} unit="g" />
            <MiniStat label="Fat" value={round(totals.fat, 1)} unit="g" />
          </div>

          {/* Add button */}
          <button
            onClick={() => setSheet({ open: true, editing: null })}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-3.5 text-sm font-semibold text-white shadow-[var(--shadow)] transition-opacity hover:opacity-90"
          >
            <Plus size={18} /> Add food
          </button>

          {/* Entries */}
          <div className="mt-6">
            {logs.length === 0 ? (
              <div className="card flex flex-col items-center px-6 py-12 text-center">
                <p className="font-medium">Nothing logged yet</p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Add your first meal and the numbers above start moving.
                </p>
              </div>
            ) : (
              <EntryList
                entries={logs}
                onEdit={(e) => setSheet({ open: true, editing: e })}
                onDelete={remove}
              />
            )}
          </div>
        </>
      )}

      {sheet.open && (
        <EntrySheet
          date={date}
          foods={foods}
          recentNames={recentNames}
          editing={sheet.editing}
          onClose={() => setSheet({ open: false, editing: null })}
          onSaved={() => {
            setSheet({ open: false, editing: null });
            load();
          }}
        />
      )}
    </div>
  );
}

function StatBlock({
  label, consumed, goal, left, unit, color,
}: {
  label: string; consumed: number; goal: number; left: number; unit: string; color: string;
}) {
  const over = left < 0;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-[var(--muted)]">{label}</span>
        <span className="num text-xs text-[var(--muted)]">goal {goal} {unit}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="num text-4xl font-semibold tracking-tight">{consumed}</span>
        <span className="text-sm text-[var(--muted)]">{unit} eaten</span>
      </div>
      <div className="mt-3">
        <ProgressBar value={consumed} max={goal} color={color} />
      </div>
      <p className="num mt-2 text-sm" style={{ color: over ? "var(--danger)" : "var(--muted)" }}>
        {over ? `${Math.abs(left)} ${unit} over` : `${left} ${unit} remaining`}
      </p>
    </div>
  );
}

function MiniStat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="card flex items-center justify-between px-4 py-3">
      <span className="text-sm text-[var(--muted)]">{label}</span>
      <span className="num text-lg font-semibold">
        {value}
        <span className="ml-0.5 text-xs font-normal text-[var(--muted)]">{unit}</span>
      </span>
    </div>
  );
}
