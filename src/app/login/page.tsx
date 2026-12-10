"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError("That email and password didn't work.");
      setBusy(false);
      return;
    }
    window.location.assign("/");
  }

  const field =
    "no-swipe h-14 w-full rounded-panel border border-line bg-ink px-4 text-[17px] text-fg placeholder:text-faint";

  return (
    <main className="flex min-h-full items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-2xl font-semibold tracking-[0.14em] text-fg">SENTINEL</h1>
        <p className="mt-2 text-center text-[15px] text-muted">Sign in to your command centre.</p>

        {!supabaseConfigured ? (
          <p className="mt-8 rounded-panel border border-line bg-panel p-4 text-sm text-muted">
            Sign-in isn't configured on this deployment yet. The Supabase URL and key are missing from the
            environment variables.
          </p>
        ) : (
          <form onSubmit={signIn} className="mt-8 grid gap-3 rounded-panel border border-line bg-panel p-5">
            <label className="grid gap-1.5 text-sm text-muted">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
              />
            </label>
            <label className="grid gap-1.5 text-sm text-muted">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={field}
              />
            </label>
            {error ? (
              <p role="alert" className="text-sm text-bad">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="mt-2 h-14 rounded-panel bg-cyan text-[17px] font-semibold text-ink disabled:opacity-60 active:opacity-80"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
