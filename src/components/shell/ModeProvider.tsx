"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";
import {
  ALL_WIDGETS,
  DEFAULT_PREFS,
  MODES,
  PREFS_KEY,
  parsePrefs,
  type ModeId,
  type Prefs,
  type WidgetId,
} from "@/lib/modes";

type ModeContextValue = {
  mode: ModeId;
  setMode: (m: ModeId) => void;
  customWidgets: WidgetId[];
  toggleCustomWidget: (w: WidgetId) => void;
  isVisible: (w: WidgetId) => boolean;
  bigClock: boolean;
};

const ModeContext = createContext<ModeContextValue | null>(null);

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loaded, setLoaded] = useState(false);
  const [dbReady, setDbReady] = useState(false);

  // Instant start from this device's copy, then the saved account settings take over.
  useEffect(() => {
    try {
      setPrefs(parsePrefs(window.localStorage.getItem(PREFS_KEY)));
    } catch {
      /* storage unavailable: keep defaults */
    }
    setLoaded(true);

    if (!supabaseConfigured) return;
    let cancelled = false;
    void (async () => {
      const { data, error } = await createClient()
        .from("user_preferences")
        .select("mode, custom_widgets")
        .maybeSingle();
      if (cancelled || error) return;
      if (data) {
        setPrefs(parsePrefs(JSON.stringify({ mode: data.mode, customWidgets: data.custom_widgets })));
      }
      setDbReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }, [prefs, loaded]);

  // Save to the account (only after the saved copy has loaded, so a fresh device can't overwrite it).
  useEffect(() => {
    if (!dbReady) return;
    const id = window.setTimeout(() => {
      void createClient()
        .from("user_preferences")
        .update({ mode: prefs.mode, custom_widgets: prefs.customWidgets })
        .not("user_id", "is", null);
    }, 600);
    return () => window.clearTimeout(id);
  }, [prefs, dbReady]);

  useEffect(() => {
    document.documentElement.dataset.mode = prefs.mode;
  }, [prefs.mode]);

  useEffect(() => {
    const onModeRequest = (event: Event) => {
      const requested = (event as CustomEvent<{ mode?: string }>).detail?.mode;
      if (requested && ["day", "focus", "night", "sleep", "custom"].includes(requested)) {
        setPrefs((p) => ({ ...p, mode: requested as ModeId }));
      }
    };
    window.addEventListener("sentinel:mode", onModeRequest);
    return () => window.removeEventListener("sentinel:mode", onModeRequest);
  }, []);

  const setMode = useCallback((mode: ModeId) => setPrefs((p) => ({ ...p, mode })), []);
  const toggleCustomWidget = useCallback((w: WidgetId) => {
    setPrefs((p) => ({
      ...p,
      customWidgets: p.customWidgets.includes(w)
        ? p.customWidgets.filter((x) => x !== w)
        : ALL_WIDGETS.map((a) => a.id).filter((id) => id === w || p.customWidgets.includes(id)),
    }));
  }, []);

  const value = useMemo<ModeContextValue>(() => {
    const widgets = prefs.mode === "custom" ? prefs.customWidgets : MODES[prefs.mode].widgets;
    return {
      mode: prefs.mode,
      setMode,
      customWidgets: prefs.customWidgets,
      toggleCustomWidget,
      isVisible: (w) => widgets.includes(w),
      bigClock: MODES[prefs.mode].bigClock,
    };
  }, [prefs, setMode, toggleCustomWidget]);

  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useMode(): ModeContextValue {
  const ctx = useContext(ModeContext);
  if (!ctx) throw new Error("useMode must be used inside <ModeProvider>");
  return ctx;
}
