"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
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

  // Stage 1 stores preferences on this device. They move to the database once login exists.
  useEffect(() => {
    try {
      setPrefs(parsePrefs(window.localStorage.getItem(PREFS_KEY)));
    } catch {
      /* storage unavailable: keep defaults */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }, [prefs, loaded]);

  useEffect(() => {
    document.documentElement.dataset.mode = prefs.mode;
  }, [prefs.mode]);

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
