"use client";

import { useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLiveRows } from "./useLiveRows";
import type { Alarm } from "./types";

const COLUMNS = "id, label, time_of_day, repeat_days, enabled, snooze_minutes, created_at";

export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_LETTER = ["S", "M", "T", "W", "T", "F", "S"];

export function hhmm(a: Alarm): string {
  return a.time_of_day.slice(0, 5);
}

export function formatClock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return new Date(2000, 0, 1, h ?? 0, m ?? 0).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
}

export function repeatLabel(days: number[]): string {
  const set = new Set(days);
  if (set.size === 0) return "Once";
  if (set.size === 7) return "Every day";
  if ([1, 2, 3, 4, 5].every((d) => set.has(d)) && set.size === 5) return "Weekdays";
  if ([0, 6].every((d) => set.has(d)) && set.size === 2) return "Weekends";
  return WEEK_ORDER.filter((d) => set.has(d)).map((d) => DAY_SHORT[d]).join(", ");
}

/** The next time this alarm will go off, on this device's clock. Null if it is switched off. */
export function nextOccurrence(a: Alarm, from: Date = new Date()): Date | null {
  if (!a.enabled) return null;
  const [h, m] = hhmm(a).split(":").map(Number);
  for (let i = 0; i <= 7; i++) {
    const c = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, h ?? 0, m ?? 0, 0, 0);
    if (c.getTime() <= from.getTime()) continue;
    if (a.repeat_days.length === 0 || a.repeat_days.includes(c.getDay())) return c;
  }
  return null;
}

export function nextAlarm(alarms: Alarm[], from: Date = new Date()): { alarm: Alarm; at: Date } | null {
  let best: { alarm: Alarm; at: Date } | null = null;
  for (const alarm of alarms) {
    const at = nextOccurrence(alarm, from);
    if (at && (!best || at < best.at)) best = { alarm, at };
  }
  return best;
}

export function untilLabel(at: Date, from: Date = new Date()): string {
  const mins = Math.max(1, Math.round((at.getTime() - from.getTime()) / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `in ${m} min`;
  if (h < 24) return m === 0 ? `in ${h} h` : `in ${h} h ${m} min`;
  const d = Math.floor(h / 24);
  return `in ${d} day${d === 1 ? "" : "s"}`;
}

export type NewAlarm = { time: string; label: string; days: number[]; snooze: number };

export function useAlarms() {
  const { rows, setRows, loading, error, setError, reload } = useLiveRows<Alarm>("alarms", COLUMNS);

  const add = useCallback(
    async (input: NewAlarm) => {
      const { data, error } = await createClient()
        .from("alarms")
        .insert({
          label: input.label.trim() || "Alarm",
          time_of_day: input.time,
          repeat_days: input.days,
          snooze_minutes: input.snooze,
          enabled: true,
        })
        .select(COLUMNS)
        .single();
      if (error || !data) {
        setError("That alarm couldn't be saved. Try again.");
        return false;
      }
      setError(null);
      setRows((r) => [data as unknown as Alarm, ...r]);
      return true;
    },
    [setRows, setError],
  );

  const setEnabled = useCallback(
    async (id: string, enabled: boolean) => {
      setRows((r) => r.map((a) => (a.id === id ? { ...a, enabled } : a)));
      const { error } = await createClient().from("alarms").update({ enabled }).eq("id", id);
      if (error) {
        setError("That change couldn't be saved.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      setRows((r) => r.filter((a) => a.id !== id));
      const { error } = await createClient().from("alarms").delete().eq("id", id);
      if (error) {
        setError("That alarm couldn't be deleted.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  const sorted = [...rows].sort((a, b) => a.time_of_day.localeCompare(b.time_of_day));
  return { alarms: sorted, loading, error, add, setEnabled, remove };
}

/**
 * Android: asks the Clock app to create this alarm (a one-off at this time).
 * Repeat days cannot be passed this way, so they are set in the Clock app.
 */
export function clockUrl(a: Alarm): string {
  const [h, m] = hhmm(a).split(":").map(Number);
  return `intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${h ?? 0};i.android.intent.extra.alarm.MINUTES=${m ?? 0};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(a.label)};end`;
}
