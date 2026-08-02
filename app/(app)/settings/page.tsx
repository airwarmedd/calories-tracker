"use client";

import { useEffect, useState } from "react";
import { Check, LogOut, Loader2 } from "lucide-react";
import type { Profile } from "@/lib/nutrition";
import { getProfile, updateProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase-browser";
import { PageHeader } from "@/components/ui";
import { useRouter } from "next/navigation";

export default function Settings() {
  const router = useRouter();
  const [p, setP] = useState<Profile | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile().then(setP);
  }, []);

  function set<K extends keyof Profile>(k: K, v: Profile[K]) {
    setP((cur) => (cur ? { ...cur, [k]: v } : cur));
  }

  async function save() {
    if (!p) return;
    setSaving(true);
    await updateProfile({
      name: p.name,
      calorie_goal: p.calorie_goal,
      protein_goal: p.protein_goal,
      fibre_goal: p.fibre_goal,
      units: p.units,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
  }

  if (!p) return <div className="card h-64 animate-pulse" />;

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your goals and preferences." />

      <div className="card mb-4 flex flex-col gap-4 p-5">
        <Row label="Name">
          <input
            value={p.name ?? ""}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Your name"
            className="field"
          />
        </Row>
        <Row label="Daily calorie goal">
          <div className="flex items-center gap-2">
            <input type="number" value={p.calorie_goal} onChange={(e) => set("calorie_goal", Number(e.target.value))} className="field num w-28 text-right" />
            <span className="text-sm text-[var(--muted)]">kcal</span>
          </div>
        </Row>
        <Row label="Daily protein goal">
          <div className="flex items-center gap-2">
            <input type="number" value={p.protein_goal} onChange={(e) => set("protein_goal", Number(e.target.value))} className="field num w-28 text-right" />
            <span className="text-sm text-[var(--muted)]">g</span>
          </div>
        </Row>
        <Row label="Daily fibre goal">
          <div className="flex items-center gap-2">
            <input type="number" value={p.fibre_goal} onChange={(e) => set("fibre_goal", Number(e.target.value))} className="field num w-28 text-right" />
            <span className="text-sm text-[var(--muted)]">g</span>
          </div>
        </Row>
        <Row label="Weight units">
          <div className="flex gap-1.5">
            {(["kg", "lb"] as const).map((u) => (
              <button
                key={u}
                onClick={() => set("units", u)}
                className="rounded-full border px-4 py-1.5 text-sm font-medium transition-colors"
                style={{
                  background: p.units === u ? "var(--accent)" : "transparent",
                  color: p.units === u ? "#fff" : "var(--ink)",
                  borderColor: p.units === u ? "var(--accent)" : "var(--line)",
                }}
              >
                {u}
              </button>
            ))}
          </div>
        </Row>
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {saving ? <Loader2 size={16} className="animate-spin" /> : saved ? <Check size={16} /> : null}
        {saved ? "Saved" : "Save changes"}
      </button>

      <button
        onClick={signOut}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--danger)]"
      >
        <LogOut size={16} /> Sign out
      </button>

      <style>{`.field{border:1px solid var(--line);background:var(--bg);border-radius:12px;padding:9px 13px;font-size:14px;outline:none}.field:focus{border-color:var(--accent)}`}</style>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}
