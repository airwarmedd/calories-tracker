"use client";

import { useMemo, useState } from "react";
import { Search, Star, X, ChevronLeft, Plus, Minus } from "lucide-react";
import type { Food, LogEntry, Meal } from "@/lib/nutrition";
import { MEALS, scale, nowHM } from "@/lib/nutrition";
import { addLog, updateLog } from "@/lib/data";

type Props = {
  date: string;
  foods: Food[];
  recentNames?: string[];
  editing?: LogEntry | null;
  defaultMeal?: Meal;
  onClose: () => void;
  onSaved: () => void;
};

export default function EntrySheet({
  date,
  foods,
  recentNames = [],
  editing = null,
  defaultMeal = "Breakfast",
  onClose,
  onSaved,
}: Props) {
  const editingFood: Food | undefined = editing
    ? foods.find((f) => f.id === editing.food_id) ?? {
        id: editing.food_id ?? "x",
        user_id: null,
        name: editing.name,
        serving: "1",
        calories: editing.calories / editing.servings || 0,
        protein: editing.protein / editing.servings || 0,
        carbs: editing.carbs / editing.servings || 0,
        fat: editing.fat / editing.servings || 0,
        fibre: editing.fibre / editing.servings || 0,
      }
    : undefined;

  const [selected, setSelected] = useState<Food | null>(editingFood ?? null);
  const [query, setQuery] = useState("");
  const [servings, setServings] = useState(editing?.servings ?? 1);
  const [meal, setMeal] = useState<Meal>(editing?.meal ?? defaultMeal);
  const [time, setTime] = useState(editing?.eaten_at ?? nowHM());
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? foods.filter((f) => f.name.toLowerCase().includes(q)) : foods;
    const recent = new Set(recentNames);
    return [...list].sort((a, b) => {
      const fa = a.is_favorite ? 1 : 0;
      const fb = b.is_favorite ? 1 : 0;
      if (fa !== fb) return fb - fa;
      const ra = recent.has(a.name) ? 1 : 0;
      const rb = recent.has(b.name) ? 1 : 0;
      if (ra !== rb) return rb - ra;
      return a.name.localeCompare(b.name);
    });
  }, [foods, query, recentNames]);

  const macros = selected ? scale(selected, servings) : null;

  async function save() {
    if (!selected || !macros) return;
    setSaving(true);
    const payload = {
      food_id: selected.id.startsWith("x") ? null : selected.id,
      name: selected.name,
      meal,
      log_date: date,
      eaten_at: time,
      servings,
      ...macros,
    };
    if (editing) await updateLog(editing.id, payload);
    else await addLog(payload);
    setSaving(false);
    onSaved();
  }

  function step(delta: number) {
    setServings((s) => Math.max(0.25, Math.round((s + delta) * 100) / 100));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="rise relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl border bg-[var(--surface)] md:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-3.5">
          <div className="flex items-center gap-2">
            {selected && !editing && (
              <button onClick={() => setSelected(null)} aria-label="Back" className="rounded-full p-1 hover:bg-[var(--surface-2)]">
                <ChevronLeft size={20} />
              </button>
            )}
            <h2 className="text-base font-semibold">
              {selected ? selected.name : editing ? "Edit entry" : "Add food"}
            </h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-[var(--surface-2)]">
            <X size={20} />
          </button>
        </div>

        {!selected ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b px-4 py-3">
              <div className="flex items-center gap-2 rounded-xl border bg-[var(--bg)] px-3">
                <Search size={16} className="text-[var(--muted)]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search foods"
                  className="w-full bg-transparent py-2.5 text-sm outline-none"
                />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
              {filtered.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-[var(--muted)]">
                  No match. Add it in the Foods tab, then log it here.
                </p>
              )}
              {filtered.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelected(f)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-[var(--surface-2)]"
                >
                  <span className="flex items-center gap-2">
                    {f.is_favorite && <Star size={13} className="fill-[var(--warn)] text-[var(--warn)]" />}
                    <span className="text-sm font-medium">{f.name}</span>
                    <span className="text-xs text-[var(--muted)]">· {f.serving}</span>
                  </span>
                  <span className="num text-xs text-[var(--muted)]">
                    {f.calories} kcal · {f.protein}g P
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5 p-5">
            {/* Servings stepper */}
            <div>
              <label className="mb-2 block text-sm font-medium">Servings</label>
              <div className="flex items-center gap-3">
                <button onClick={() => step(-0.25)} className="grid h-10 w-10 place-items-center rounded-xl border hover:bg-[var(--surface-2)]" aria-label="Less">
                  <Minus size={16} />
                </button>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={servings}
                  onChange={(e) => setServings(Math.max(0.25, Number(e.target.value) || 0.25))}
                  className="num w-24 rounded-xl border bg-[var(--bg)] px-3 py-2.5 text-center text-lg font-semibold outline-none focus:border-[var(--accent)]"
                />
                <button onClick={() => step(0.25)} className="grid h-10 w-10 place-items-center rounded-xl border hover:bg-[var(--surface-2)]" aria-label="More">
                  <Plus size={16} />
                </button>
                <span className="ml-1 text-xs text-[var(--muted)]">of {selected.serving}</span>
              </div>
            </div>

            {/* Live macros */}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {macros && [
                ["Calories", macros.calories, "kcal"],
                ["Protein", macros.protein, "g"],
                ["Fibre", macros.fibre, "g"],
                ["Carbs", macros.carbs, "g"],
                ["Fat", macros.fat, "g"],
              ].map(([label, val, unit]) => (
                <div key={label as string} className="rounded-xl bg-[var(--surface-2)] px-2 py-2.5 text-center">
                  <div className="num text-base font-semibold">{val}</div>
                  <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">{label}</div>
                </div>
              ))}
            </div>

            {/* Meal */}
            <div>
              <label className="mb-2 block text-sm font-medium">Meal</label>
              <div className="grid grid-cols-4 gap-2">
                {MEALS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMeal(m)}
                    className="rounded-xl border py-2 text-xs font-medium transition-colors"
                    style={{
                      background: meal === m ? "var(--accent)" : "transparent",
                      color: meal === m ? "#fff" : "var(--ink)",
                      borderColor: meal === m ? "var(--accent)" : "var(--line)",
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Time */}
            <div>
              <label className="mb-2 block text-sm font-medium">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="num rounded-xl border bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              onClick={save}
              disabled={saving}
              className="rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {editing ? "Save changes" : "Add to log"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
