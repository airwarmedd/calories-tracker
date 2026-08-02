"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid, Cell,
} from "recharts";
import type { LogEntry, Profile } from "@/lib/nutrition";
import { sumTotals, localISO, todayISO, round } from "@/lib/nutrition";
import { getLogsRange, getProfile } from "@/lib/data";
import { PageHeader } from "@/components/ui";

const RANGES = [
  { key: "14", label: "14 days", days: 14 },
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
] as const;

export default function Analytics() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[1]);
  const [loading, setLoading] = useState(true);

  const from = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - (range.days - 1));
    return localISO(d);
  }, [range]);

  const load = useCallback(async () => {
    const [l, p] = await Promise.all([getLogsRange(from, todayISO()), getProfile()]);
    setLogs(l);
    setProfile(p);
    setLoading(false);
  }, [from]);

  useEffect(() => {
    load();
  }, [load]);

  const calGoal = profile?.calorie_goal ?? 1350;
  const proGoal = profile?.protein_goal ?? 75;
  const fibGoal = profile?.fibre_goal ?? 30;

  const series = useMemo(() => {
    const map = new Map<string, LogEntry[]>();
    for (const l of logs) {
      const arr = map.get(l.log_date) ?? [];
      arr.push(l);
      map.set(l.log_date, arr);
    }
    const out: { date: string; label: string; calories: number; protein: number; fibre: number }[] = [];
    for (let i = range.days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = localISO(d);
      const t = sumTotals(map.get(iso) ?? []);
      out.push({
        date: iso,
        label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        calories: round(t.calories),
        protein: round(t.protein, 1),
        fibre: round(t.fibre, 1),
      });
    }
    return out;
  }, [logs, range]);

  const logged = series.filter((d) => d.calories > 0 || d.protein > 0);
  const avgCal = logged.length ? round(logged.reduce((s, d) => s + d.calories, 0) / logged.length) : 0;
  const avgPro = logged.length ? round(logged.reduce((s, d) => s + d.protein, 0) / logged.length, 1) : 0;
  const proHit = logged.filter((d) => d.protein >= proGoal).length;
  const calWithin = logged.filter((d) => d.calories > 0 && d.calories <= calGoal).length;
  const avgFib = logged.length ? round(logged.reduce((s, d) => s + d.fibre, 0) / logged.length, 1) : 0;
  const fibHit = logged.filter((d) => d.fibre >= fibGoal).length;

  return (
    <div>
      <PageHeader title="Trends" subtitle="How the numbers move over time." />

      <div className="mb-4 flex gap-1.5">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r)}
            className="rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              background: range.key === r.key ? "var(--accent-soft)" : "transparent",
              color: range.key === r.key ? "var(--accent)" : "var(--muted)",
              borderColor: range.key === r.key ? "var(--accent)" : "var(--line)",
            }}
          >
            {r.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card h-64 animate-pulse" />
      ) : logged.length === 0 ? (
        <div className="card px-6 py-12 text-center text-sm text-[var(--muted)]">
          No data in this range yet. Log a few days and trends appear here.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Summary label="Avg calories" value={avgCal} unit="kcal" />
            <Summary label="Avg protein" value={avgPro} unit="g" />
            <Summary label="Avg fibre" value={avgFib} unit="g" />
            <Summary label="Protein goal hit" value={proHit} unit={`/ ${logged.length} d`} />
            <Summary label="Fibre goal hit" value={fibHit} unit={`/ ${logged.length} d`} />
            <Summary label="Within calories" value={calWithin} unit={`/ ${logged.length} d`} />
          </div>

          <ChartCard title="Daily calories" goal={calGoal} goalLabel={`goal ${calGoal}`}>
            <BarChart data={series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTip unit="kcal" />} cursor={{ fill: "var(--surface-2)" }} />
              <ReferenceLine y={calGoal} stroke="var(--muted)" strokeDasharray="4 4" />
              <Bar dataKey="calories" radius={[4, 4, 0, 0]}>
                {series.map((d, i) => (
                  <Cell key={i} fill={d.calories > calGoal ? "var(--danger)" : "var(--accent)"} />
                ))}
              </Bar>
            </BarChart>
          </ChartCard>

          <ChartCard title="Daily protein" goal={proGoal} goalLabel={`goal ${proGoal}g`}>
            <BarChart data={series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTip unit="g" />} cursor={{ fill: "var(--surface-2)" }} />
              <ReferenceLine y={proGoal} stroke="var(--muted)" strokeDasharray="4 4" />
              <Bar dataKey="protein" radius={[4, 4, 0, 0]}>
                {series.map((d, i) => (
                  <Cell key={i} fill={d.protein >= proGoal ? "var(--accent)" : "var(--accent-dim)"} />
                ))}
              </Bar>
            </BarChart>
          </ChartCard>

          <ChartCard title="Daily fibre" goal={fibGoal} goalLabel={`goal ${fibGoal}g`}>
            <BarChart data={series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted)" }} interval="preserveStartEnd" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTip unit="g" />} cursor={{ fill: "var(--surface-2)" }} />
              <ReferenceLine y={fibGoal} stroke="var(--muted)" strokeDasharray="4 4" />
              <Bar dataKey="fibre" radius={[4, 4, 0, 0]}>
                {series.map((d, i) => (
                  <Cell key={i} fill={d.fibre >= fibGoal ? "var(--accent)" : "var(--accent-dim)"} />
                ))}
              </Bar>
            </BarChart>
          </ChartCard>
        </div>
      )}
    </div>
  );
}

function Summary({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="card px-4 py-3">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="num mt-1 text-xl font-semibold">
        {value}
        <span className="ml-1 text-xs font-normal text-[var(--muted)]">{unit}</span>
      </div>
    </div>
  );
}

function ChartCard({ title, goalLabel, children }: { title: string; goal: number; goalLabel: string; children: React.ReactElement }) {
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-xs text-[var(--muted)]">{goalLabel}</span>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  );
}

function ChartTip({ active, payload, unit }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card px-3 py-2 text-xs">
      <div className="num font-semibold">{payload[0].value} {unit}</div>
      <div className="text-[var(--muted)]">{payload[0].payload.label}</div>
    </div>
  );
}
