"use client";

import { useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLiveRows } from "./useLiveRows";
import type { Goal } from "./types";

const COLUMNS = "id, title, target_value, current_value, unit, deadline, status, created_at";

export function goalPercent(g: Goal): number | null {
  if (!g.target_value) return null;
  return Math.max(0, Math.min(100, Math.round((g.current_value / g.target_value) * 100)));
}

export function useGoals() {
  const { rows, setRows, loading, error, setError, reload } = useLiveRows<Goal>("goals", COLUMNS);

  const add = useCallback(
    async (input: { title: string; target: number | null; unit: string }) => {
      const { data, error } = await createClient()
        .from("goals")
        .insert({ title: input.title, target_value: input.target, unit: input.unit.trim() || null })
        .select(COLUMNS)
        .single();
      if (error || !data) {
        setError("That goal couldn't be saved. Try again.");
        return false;
      }
      setRows((r) => [data as unknown as Goal, ...r]);
      return true;
    },
    [setRows, setError],
  );

  const patch = useCallback(
    async (id: string, changes: Partial<Pick<Goal, "current_value" | "status">>) => {
      setRows((r) => r.map((g) => (g.id === id ? { ...g, ...changes } : g)));
      const { error } = await createClient().from("goals").update(changes).eq("id", id);
      if (error) {
        setError("That change couldn't be saved.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      setRows((r) => r.filter((g) => g.id !== id));
      const { error } = await createClient().from("goals").delete().eq("id", id);
      if (error) {
        setError("That goal couldn't be deleted.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  return { goals: rows, loading, error, add, patch, remove };
}
