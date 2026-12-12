"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";

/** Current time, ticking each second. null until mounted (avoids hydration mismatch). */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return online;
}

export function useStandalone(): boolean {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const nav = navigator as Navigator & { standalone?: boolean };
    const update = () => setStandalone(mq.matches || nav.standalone === true);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return standalone;
}

type WakeLockSentinelLike = { release: () => Promise<void> };
type WakeLockNav = Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLockSentinelLike> } };

/** Screen Wake Lock: asks the browser not to dim or sleep the screen. Not supported everywhere. */
export function useWakeLock() {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lock, setLock] = useState<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    setSupported(Boolean((navigator as WakeLockNav).wakeLock));
  }, []);

  useEffect(() => {
    if (!active) return;
    let current: WakeLockSentinelLike | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        const l = await (navigator as WakeLockNav).wakeLock!.request("screen");
        if (cancelled) {
          void l.release();
          return;
        }
        current = l;
        setLock(l);
        setError(null);
      } catch {
        setActive(false);
        setError("The browser refused to keep the screen awake.");
      }
    };
    void acquire();
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (current) void current.release();
      setLock(null);
    };
  }, [active]);

  return { supported, active, error, held: lock !== null, setActive };
}

export type DbStatus = "checking" | "connected" | "error" | "unconfigured";

/** Asks the database a trivial question as the signed-in user, so the status is real. */
export function useDbStatus(): DbStatus {
  const [status, setStatus] = useState<DbStatus>(supabaseConfigured ? "checking" : "unconfigured");
  useEffect(() => {
    if (!supabaseConfigured) return;
    let cancelled = false;
    void createClient()
      .from("profiles")
      .select("id", { head: true, count: "exact" })
      .then(({ error }) => {
        if (!cancelled) setStatus(error ? "error" : "connected");
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}

export type AiStatus = "checking" | "ready" | "not-set-up" | "error";

/** Asks the server whether the AI key is configured (the key itself never reaches the browser). */
export function useAiStatus(): AiStatus {
  const [status, setStatus] = useState<AiStatus>(supabaseConfigured ? "checking" : "not-set-up");
  useEffect(() => {
    if (!supabaseConfigured) return;
    let cancelled = false;
    fetch("/api/ai/status")
      .then((r) => (r.ok ? (r.json() as Promise<{ configured: boolean }>) : Promise.reject(new Error("status"))))
      .then((d) => {
        if (!cancelled) setStatus(d.configured ? "ready" : "not-set-up");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}
