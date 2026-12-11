"use client";

import { useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLiveRows } from "./useLiveRows";
import type { Priority, Task } from "./types";

const COLUMNS = "id, title, priority, due_at, completed_at, created_at";
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Open tasks first (soonest due, then highest priority), finished tasks last. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (!!a.completed_at !== !!b.completed_at) return a.completed_at ? 1 : -1;
    if (a.completed_at && b.completed_at) return b.completed_at.localeCompare(a.completed_at);
    const ad = a.due_at ?? "9999";
    const bd = b.due_at ?? "9999";
    if (ad !== bd) return ad.localeCompare(bd);
    return RANK[a.priority] - RANK[b.priority];
  });
}

export function useTasks() {
  const { rows, setRows, loading, error, setError, reload } = useLiveRows<Task>("tasks", COLUMNS);

  const add = useCallback(
    async (input: { title: string; priority: Priority; due: string }) => {
      const due_at = input.due ? new Date(`${input.due}T23:59:00`).toISOString() : null;
      const { data, error } = await createClient()
        .from("tasks")
        .insert({ title: input.title, priority: input.priority, due_at })
        .select(COLUMNS)
        .single();
      if (error || !data) {
        setError("That task couldn't be saved. Try again.");
        return false;
      }
      setRows((r) => [data as unknown as Task, ...r]);
      return true;
    },
    [setRows, setError],
  );

  const toggle = useCallback(
    async (task: Task) => {
      const completed_at = task.completed_at ? null : new Date().toISOString();
      setRows((r) => r.map((t) => (t.id === task.id ? { ...t, completed_at } : t)));
      const { error } = await createClient().from("tasks").update({ completed_at }).eq("id", task.id);
      if (error) {
        setError("That change couldn't be saved.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      setRows((r) => r.filter((t) => t.id !== id));
      const { error } = await createClient().from("tasks").delete().eq("id", id);
      if (error) {
        setError("That task couldn't be deleted.");
        void reload();
      }
    },
    [setRows, setError, reload],
  );

  return { tasks: sortTasks(rows), loading, error, add, toggle, remove };
}

export function dueLabel(due: string | null, done: boolean): { text: string; overdue: boolean } | null {
  if (!due) return null;
  const d = new Date(due);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(d) - start(today)) / 86400000);
  if (days === 0) return { text: "Due today", overdue: false };
  if (days === 1) return { text: "Due tomorrow", overdue: false };
  if (days < 0) return { text: done ? "Was due " + d.toLocaleDateString("en-AU", { day: "numeric", month: "short" }) : "Overdue", overdue: !done };
  return { text: d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" }), overdue: false };
}
