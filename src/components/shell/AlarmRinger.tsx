"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";
import { formatClock, hhmm, useAlarms } from "@/lib/data/alarms";
import type { Alarm } from "@/lib/data/types";

type Ringing = { alarm: Alarm };

/**
 * In-app alarm. It only works while SENTINEL is open and the screen is awake;
 * the real wake-up alarm should be created in the Clock app (Add to Clock).
 */
export function AlarmRinger() {
  const { alarms } = useAlarms();
  const [ringing, setRinging] = useState<Ringing | null>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const fired = useRef(new Set<string>());
  const snoozed = useRef(new Map<string, number>());
  const audio = useRef<AudioContext | null>(null);
  const alarmsRef = useRef(alarms);
  alarmsRef.current = alarms;

  // Browsers only allow sound after a tap, so prepare the audio engine on the first one.
  useEffect(() => {
    const unlock = () => {
      if (!audio.current) {
        const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) audio.current = new Ctx();
      }
      void audio.current?.resume();
    };
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (ringing) return;
      const now = new Date();
      const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const dayStamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

      for (const [alarmId, until] of snoozed.current) {
        if (until <= now.getTime()) {
          const a = alarmsRef.current.find((x) => x.id === alarmId);
          snoozed.current.delete(alarmId);
          if (a?.enabled) {
            setRinging({ alarm: a });
            return;
          }
        }
      }
      for (const a of alarmsRef.current) {
        if (!a.enabled || hhmm(a) !== clock) continue;
        if (a.repeat_days.length > 0 && !a.repeat_days.includes(now.getDay())) continue;
        const key = `${a.id}|${dayStamp}|${clock}`;
        if (fired.current.has(key)) continue;
        fired.current.add(key);
        setRinging({ alarm: a });
        return;
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [ringing]);

  // Beep while ringing.
  useEffect(() => {
    if (!ringing) return;
    const beep = () => {
      const ctx = audio.current;
      if (!ctx || ctx.state !== "running") {
        setSoundBlocked(true);
        return;
      }
      setSoundBlocked(false);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.42);
    };
    beep();
    const id = window.setInterval(beep, 800);
    return () => window.clearInterval(id);
  }, [ringing]);

  const dismiss = useCallback(() => {
    if (!ringing) return;
    const a = ringing.alarm;
    setRinging(null);
    // A one-off alarm switches itself off after it has rung.
    if (a.repeat_days.length === 0 && supabaseConfigured) {
      void createClient().from("alarms").update({ enabled: false }).eq("id", a.id);
    }
  }, [ringing]);

  const snooze = useCallback(() => {
    if (!ringing) return;
    const a = ringing.alarm;
    snoozed.current.set(a.id, Date.now() + a.snooze_minutes * 60000);
    setRinging(null);
  }, [ringing]);

  if (!ringing) return null;
  const a = ringing.alarm;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-6 text-center" role="alertdialog" aria-modal="true" aria-label="Alarm">
      <p className="text-lg text-muted">{a.label}</p>
      <p className="mt-2 font-mono text-[6rem] font-light leading-none tabular-nums text-fg">{formatClock(hhmm(a))}</p>
      {soundBlocked ? <p className="mt-4 text-sm text-warn">Sound is blocked until you tap the screen once.</p> : null}
      <div className="mt-10 flex gap-4">
        <button type="button" onClick={snooze} className="h-16 min-w-40 rounded-panel border border-line px-8 text-lg text-fg active:bg-raised">
          Snooze {a.snooze_minutes} min
        </button>
        <button type="button" onClick={dismiss} className="h-16 min-w-40 rounded-panel bg-cyan px-8 text-lg font-semibold text-ink active:opacity-80">
          Dismiss
        </button>
      </div>
    </div>
  );
}
