"use client";

import { useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLiveRows } from "./useLiveRows";
import type { CalendarEvent } from "./types";

const COLUMNS = "id, title, location, starts_at, ends_at, all_day, created_at";

export type NewEvent = {
  title: string;
  date: string; // YYYY-MM-DD
  allDay: boolean;
  start: string; // HH:MM
  end: string; // HH:MM or ""
  location: string;
};

function startOfToday(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Events that haven't finished yet (all-day events count for the whole day). */
export function isUpcoming(e: CalendarEvent): boolean {
  if (e.all_day) return new Date(e.starts_at).getTime() >= startOfToday();
  const end = e.ends_at ? new Date(e.ends_at).getTime() : new Date(e.starts_at).getTime() + 30 * 60000;
  return end >= Date.now();
}

export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function dayHeading(iso: string): string {
  const d = new Date(iso);
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - startOfToday()) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return d.toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" });
}

export function timeLabel(e: CalendarEvent): string {
  if (e.all_day) return "All day";
  const fmt = (iso: string) => new Date(iso).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
  return e.ends_at ? `${fmt(e.starts_at)} – ${fmt(e.ends_at)}` : fmt(e.starts_at);
}

export function useEvents() {
  const { rows, setRows, loading, error, setError, reload } = useLiveRows<CalendarEvent>("events", COLUMNS);

  const add = useCallback(
    async (input: NewEvent): Promise<boolean> => {
      const starts = input.allDay ? new Date(`${input.date}T00:00:00`) : new Date(`${input.date}T${input.start}:00`);
      let ends: Date | null = null;
      if (!input.allDay && input.end) {
        ends = new Date(`${input.date}T${input.end}:00`);
        if (ends.getTime() < starts.getTime()) {
          setError("The end time can't be before the start time.");
          return false;
        }
      }
      if (Number.isNaN(starts.getTime())) {
        setError("That date or time isn't valid.");
        return false;
      }
      const { data, error } = await createClient()
        .from("events")
        .insert({
          title: input.title,
          location: input.location.trim() || null,
          starts_at: starts.toISOString(),
          ends_at: ends ? ends.toISOString() : null,
          all_day: input.allDay,
        })
        .select(COLUMNS)
        .single();
      if (error || !data) {
        setError("That event couldn't be saved. Try again.");
        return false;
      }
      setError(null);
      setRows((r) => [data as unknown as CalendarEvent, ...r]);
      return true;
    },
    [setRows, setError],
  );

  const remove = useCallback(
    async (id: string) => {
      setRows((r) => r.filter((e) => e.id !== id));
      const { error } = await createClient().from("events").delete().eq("id", id);
      if (error) {
        setError("That event couldn't be deleted.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  const sorted = [...rows].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return { events: sorted, loading, error, add, remove };
}
