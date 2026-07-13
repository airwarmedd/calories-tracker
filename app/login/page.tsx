"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-browser";
import { Apple, Loader2, MailCheck } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function sendLink() {
    if (!email.trim()) return;
    setStatus("sending");
    setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
    });
    if (error) {
      setError(error.message);
      setStatus("error");
    } else {
      setStatus("sent");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm rise">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[var(--accent)] text-white shadow-[var(--shadow)]">
            <Apple size={26} />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">Nourish</h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Log what you eat. Watch calories and protein. Keep the history forever.
          </p>
        </div>

        {status === "sent" ? (
          <div className="card flex flex-col items-center p-6 text-center">
            <MailCheck size={28} className="text-[var(--accent)]" />
            <p className="mt-3 font-medium">Check your inbox</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              A sign-in link is on its way to {email}. Open it on this device.
            </p>
          </div>
        ) : (
          <div className="card p-5">
            <label className="mb-1.5 block text-sm font-medium">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendLink()}
              placeholder="you@example.com"
              className="w-full rounded-xl border bg-[var(--bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
            {error && <p className="mt-2 text-sm text-[var(--danger)]">{error}</p>}
            <button
              onClick={sendLink}
              disabled={status === "sending"}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {status === "sending" && <Loader2 size={16} className="animate-spin" />}
              Send sign-in link
            </button>
            <p className="mt-3 text-center text-xs text-[var(--muted)]">
              No password. We email you a one-time link.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
