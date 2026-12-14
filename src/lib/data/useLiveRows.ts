"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";

type Table = "tasks" | "goals" | "events" | "alarms" | "training_sessions";

/**
 * Loads a table's rows (Row Level Security limits them to the signed-in user)
 * and reloads whenever anything changes, including changes made on another device.
 */
export function useLiveRows<T extends { id: string }>(table: Table, columns: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const channelId = useId();

  const reload = useCallback(async () => {
    if (!supabaseConfigured) return;
    const { data, error } = await createClient().from(table).select(columns).order("created_at", { ascending: false });
    if (error) {
      setError("Couldn't load your data. Check your connection.");
    } else {
      setRows((data ?? []) as unknown as T[]);
      setError(null);
    }
    setLoading(false);
  }, [table, columns]);

  useEffect(() => {
    if (!supabaseConfigured) return;
    void reload();
    const supabase = createClient();
    const channel = supabase
      .channel(`${table}-${channelId}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => void reload())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [table, channelId, reload]);

  return { rows, setRows, loading, error, setError, reload };
}
