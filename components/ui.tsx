"use client";

import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";

export function ProgressBar({
  value,
  max,
  color,
  height = 10,
}: {
  value: number;
  max: number;
  color: string;
  height?: number;
}) {
  const [w, setW] = useState(0);
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  useEffect(() => {
    const t = requestAnimationFrame(() => setW(pct));
    return () => cancelAnimationFrame(t);
  }, [pct]);
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-[var(--surface-2)]"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemax={Math.round(max)}
    >
      <div className="bar-fill h-full rounded-full" style={{ width: `${w}%`, background: color }} />
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>}
      </div>
      <ThemeToggle />
    </header>
  );
}
