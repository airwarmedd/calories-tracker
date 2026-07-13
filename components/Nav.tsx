"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CalendarDays, Apple, LineChart, Scale, Settings } from "lucide-react";

const links = [
  { href: "/", label: "Today", icon: Home },
  { href: "/history", label: "History", icon: CalendarDays },
  { href: "/foods", label: "Foods", icon: Apple },
  { href: "/analytics", label: "Trends", icon: LineChart },
  { href: "/weight", label: "Weight", icon: Scale },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Nav() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      {/* Mobile: bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-[var(--surface)]/95 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 py-2.5 text-[10px]"
              style={{ color: active(href) ? "var(--accent)" : "var(--muted)" }}
            >
              <Icon size={19} strokeWidth={active(href) ? 2.4 : 1.8} />
              {label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Desktop: left rail */}
      <nav className="fixed left-0 top-0 z-40 hidden h-full w-56 flex-col border-r bg-[var(--surface)] px-4 py-6 md:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--accent)] text-white">
            <Apple size={17} />
          </span>
          <span className="text-lg font-semibold tracking-tight">Nourish</span>
        </div>
        <div className="flex flex-col gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
              style={{
                color: active(href) ? "var(--accent)" : "var(--ink)",
                background: active(href) ? "var(--accent-soft)" : "transparent",
              }}
            >
              <Icon size={18} strokeWidth={active(href) ? 2.3 : 1.9} />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
