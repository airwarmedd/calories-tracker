"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { Plus, Trash2, X } from "lucide-react";
import type { Profile, WeightEntry } from "@/lib/nutrition";
import { localISO, todayISO, round, prettyDate } from "@/lib/nutrition";
import { getWeights, getProfile, saveWeight, deleteWeight } from "@/lib/data";
import { PageHeader } from "@/components/ui";

const KG_TO_LB = 2.20462;

export default function Weight() {
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const [w, p] = await Promise.all([getWeights(), getProfile()]);
    setWeights(w);
    setProfile(p);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unit = profile?.units ?? "kg";
  const toDisplay = (kg: number) => (unit === "lb" ? kg * KG_TO_LB : kg);

  const series = useMemo(() => {
    const sorted = [...weights].sort((a, b) => a.log_date.localeCompare(b.log_date));
    return sorted.map((w, i) => {
      const window = sorted.slice(Math.max(0, i - 6), i + 1);
      const avg = window.reduce((s, x) => s + x.weight_kg, 0) / window.length;
      return {
        date: w.log_date,
        label: new Date(w.log_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        weight: round(toDisplay(w.weight_kg), 1),
        rolling: round(toDisplay(avg), 1),
      };
    });
  }, [weights, unit]);

  const stats = useMemo(() => {
    if (weights.length === 0) return null;
    const sorted = [...weights].sort((a, b) => a.log_date.localeCompare(b.log_date));
    const first = sorted[0].weight_kg;
    const last = sorted[sorted.length - 1].weight_kg;
    const change = toDisplay(last - first);
    const week = sorted.filter((w) => daysAgo(w.log_date) <= 7);
    const month = sorted.filter((w) => daysAgo(w.log_date) <= 30);
    const avg = (arr: WeightEntry[]) => arr.reduce((s, x) => s + x.weight_kg, 0) / arr.length;
    return {
      current: round(toDisplay(last), 1),
      change: round(change, 1),
      week: week.length ? round(toDisplay(avg(week)), 1) : null,
      month: month.length ? round(toDisplay(avg(month)), 1) : null,
    };
  }, [weights, unit]);

  return (
    <div>
      <PageHeader title="Weight" subtitle="Daily noise smoothed by a 7-day average." />

      {loading ? (
        <div className="card h-64 animate-pulse" />
      ) : (
        <>
          {stats && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Summary label="Current" value={stats.current} unit={unit} />
              <Summary label="Total change" value={stats.change} unit={unit} signed />
              <Summary label="7-day avg" value={stats.week ?? 0} unit={unit} />
              <Summary label="30-day avg" value={stats.month ?? 0} unit={unit} />
            </div>
          )}

          {series.length >= 2 ? (
            <div className="card mb-4 p-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
                    <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
                    <Tooltip content={<WeightTip unit={unit} />} />
                    <Line type="monotone" dataKey="weight" stroke="var(--accent-dim)" strokeWidth={1.5} dot={false} />
                    <Line type="monotone" dataKey="rolling" stroke="var(--accent)" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex justify-center gap-4 text-xs text-[var(--muted)]">
                <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 rounded bg-[var(--accent-dim)]" /> Daily</span>
                <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 rounded bg-[var(--accent)]" /> 7-day average</span>
              </div>
            </div>
          ) : (
            <div className="card mb-4 px-6 py-10 text-center text-sm text-[var(--muted)]">
              Log a few days to see your trend line.
            </div>
          )}

          <button
            onClick={() => setAdding(true)}
            className="mb-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus size={17} /> Log weight
          </button>

          {weights.length > 0 && (
            <div className="card divide-y overflow-hidden">
              {[...weights].sort((a, b) => b.log_date.localeCompare(a.log_date)).map((w) => (
                <div key={w.id} className="flex items-center justify-between px-4 py-3">
                  <span className="text-sm font-medium">{prettyDate(w.log_date)}</span>
                  <div className="flex items-center gap-3">
                    <span className="num text-sm">{round(toDisplay(w.weight_kg), 1)} {unit}</span>
                    <button
                      onClick={async () => { setWeights((c) => c.filter((x) => x.id !== w.id)); await deleteWeight(w.id); }}
                      aria-label="Delete" className="text-[var(--muted)] hover:text-[var(--danger)]"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {adding && (
        <WeightForm
          unit={unit}
          onClose={() => setAdding(false)}
          onSaved={async (date, kg) => {
            await saveWeight(date, kg);
            setAdding(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function daysAgo(iso: string) {
  const d = new Date(iso);
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

function Summary({ label, value, unit, signed }: { label: string; value: number; unit: string; signed?: boolean }) {
  const display = signed && value > 0 ? `+${value}` : `${value}`;
  return (
    <div className="card px-4 py-3">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="num mt-1 text-xl font-semibold">
        {display}<span className="ml-1 text-xs font-normal text-[var(--muted)]">{unit}</span>
      </div>
    </div>
  );
}

function WeightForm({ unit, onClose, onSaved }: { unit: "kg" | "lb"; onClose: () => void; onSaved: (date: string, kg: number) => void }) {
  const [date, setDate] = useState(todayISO());
  const [val, setVal] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="rise relative z-10 w-full max-w-sm rounded-t-3xl border bg-[var(--surface)] p-5 md:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Log weight</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-[var(--surface-2)]"><X size={20} /></button>
        </div>
        <label className="mb-1 block text-xs font-medium text-[var(--muted)]">Date</label>
        <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)}
          className="num mb-3 w-full rounded-xl border bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]" />
        <label className="mb-1 block text-xs font-medium text-[var(--muted)]">Weight ({unit})</label>
        <input type="number" step="0.1" autoFocus value={val} onChange={(e) => setVal(e.target.value)} placeholder="0.0"
          className="num mb-4 w-full rounded-xl border bg-[var(--bg)] px-3 py-2.5 text-lg font-semibold outline-none focus:border-[var(--accent)]" />
        <button
          onClick={() => { const n = Number(val); if (n > 0) onSaved(date, unit === "lb" ? n / KG_TO_LB : n); }}
          className="w-full rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          Save
        </button>
      </div>
    </div>
  );
}

function WeightTip({ active, payload, unit }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="card px-3 py-2 text-xs">
      <div className="num font-semibold">{p.weight} {unit}</div>
      <div className="num text-[var(--muted)]">avg {p.rolling} {unit}</div>
      <div className="text-[var(--muted)]">{p.label}</div>
    </div>
  );
}
