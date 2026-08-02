"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Star, Plus, Pencil, Trash2, X } from "lucide-react";
import type { Food } from "@/lib/nutrition";
import { getFoods, getUserId, saveFood, deleteFood, toggleFavorite } from "@/lib/data";
import { PageHeader } from "@/components/ui";

export default function Foods() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [uid, setUid] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"all" | "favorites" | "mine">("all");
  const [editing, setEditing] = useState<Partial<Food> | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [f, id] = await Promise.all([getFoods(), getUserId()]);
    setFoods(f);
    setUid(id);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods.filter((f) => {
      if (q && !f.name.toLowerCase().includes(q)) return false;
      if (tab === "favorites" && !f.is_favorite) return false;
      if (tab === "mine" && f.user_id !== uid) return false;
      return true;
    });
  }, [foods, query, tab, uid]);

  async function fav(f: Food) {
    setFoods((cur) => cur.map((x) => (x.id === f.id ? { ...x, is_favorite: !x.is_favorite } : x)));
    await toggleFavorite(f.id, !f.is_favorite);
  }

  async function remove(f: Food) {
    setFoods((cur) => cur.filter((x) => x.id !== f.id));
    await deleteFood(f.id);
  }

  return (
    <div>
      <PageHeader title="Foods" subtitle="Your database. Star the ones you eat often." />

      <div className="mb-3 flex items-center gap-2 rounded-xl border bg-[var(--surface)] px-3">
        <Search size={16} className="text-[var(--muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search foods"
          className="w-full bg-transparent py-2.5 text-sm outline-none"
        />
      </div>

      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(["all", "favorites", "mine"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors"
              style={{
                background: tab === t ? "var(--accent-soft)" : "transparent",
                color: tab === t ? "var(--accent)" : "var(--muted)",
                borderColor: tab === t ? "var(--accent)" : "var(--line)",
              }}
            >
              {t === "mine" ? "My foods" : t}
            </button>
          ))}
        </div>
        <button
          onClick={() => setEditing({ name: "", serving: "1", calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 })}
          className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Plus size={15} /> New food
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-14 animate-pulse" />)}</div>
      ) : shown.length === 0 ? (
        <div className="card px-6 py-12 text-center text-sm text-[var(--muted)]">Nothing here yet.</div>
      ) : (
        <div className="card divide-y overflow-hidden">
          {shown.map((f) => {
            const mine = f.user_id === uid;
            return (
              <div key={f.id} className="flex items-center gap-3 px-4 py-3">
                <button onClick={() => fav(f)} aria-label="Favorite" className="shrink-0">
                  <Star
                    size={17}
                    className={f.is_favorite ? "fill-[var(--warn)] text-[var(--warn)]" : "text-[var(--muted)]"}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{f.name}</div>
                  <div className="num text-xs text-[var(--muted)]">
                    {f.serving} · {f.calories} kcal · {f.protein}g P · {f.fibre}g Fb · {f.carbs}g C · {f.fat}g F
                  </div>
                </div>
                {mine && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => setEditing(f)} aria-label="Edit" className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => remove(f)} aria-label="Delete" className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--danger)]">
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <FoodForm
          food={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function FoodForm({
  food, onClose, onSaved,
}: {
  food: Partial<Food>; onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = useState<Partial<Food>>(food);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof Food, v: string) =>
    setF((cur) => ({ ...cur, [k]: k === "name" || k === "serving" ? v : Number(v) }));

  async function submit() {
    if (!f.name?.trim()) return;
    setSaving(true);
    await saveFood(f as Food);
    setSaving(false);
    onSaved();
  }

  const fields: [keyof Food, string, string][] = [
    ["calories", "Calories", "kcal"],
    ["protein", "Protein", "g"],
    ["fibre", "Fibre", "g"],
    ["carbs", "Carbs", "g"],
    ["fat", "Fat", "g"],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="rise relative z-10 w-full max-w-md rounded-t-3xl border bg-[var(--surface)] p-5 md:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{f.id ? "Edit food" : "New food"}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 hover:bg-[var(--surface-2)]"><X size={20} /></button>
        </div>
        <div className="flex flex-col gap-3">
          <Field label="Name">
            <input value={f.name ?? ""} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Palak paneer" className="input" />
          </Field>
          <Field label="Serving">
            <input value={f.serving ?? ""} onChange={(e) => set("serving", e.target.value)} placeholder="e.g. 150 g" className="input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(([k, label, unit]) => (
              <Field key={k} label={`${label} (${unit})`}>
                <input type="number" step="0.1" value={String(f[k] ?? 0)} onChange={(e) => set(k, e.target.value)} className="input num" />
              </Field>
            ))}
          </div>
          <button
            onClick={submit}
            disabled={saving}
            className="mt-1 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {f.id ? "Save changes" : "Add food"}
          </button>
        </div>
      </div>
      <style>{`.input{width:100%;border:1px solid var(--line);background:var(--bg);border-radius:12px;padding:10px 14px;font-size:14px;outline:none}.input:focus{border-color:var(--accent)}`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-[var(--muted)]">{label}</span>
      {children}
    </label>
  );
}
