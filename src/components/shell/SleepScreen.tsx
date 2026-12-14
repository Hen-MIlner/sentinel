"use client";

import { useMode } from "./ModeProvider";
import { formatClock, hhmm, nextAlarm, useAlarms } from "@/lib/data/alarms";
import { useNow } from "./hooks";

/** Bedside clock with a permanently visible exit control so Sleep mode is recoverable. */
export function SleepScreen() {
  const now = useNow();
  const { setMode } = useMode();
  const { alarms } = useAlarms();

  const next = now ? nextAlarm(alarms, now) : null;
  const nextText = next ? `Next alarm ${formatClock(hhmm(next.alarm))}` : "No alarm set";
  const time = now?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) ?? "";

  return (
    <main className="relative flex h-dvh min-h-dvh w-full flex-col items-center justify-center bg-black">
      <p className="font-mono text-[22vw] font-light leading-none tabular-nums text-fg lg:text-[16rem]">
        {time}
      </p>
      <p className="mt-8 text-lg text-muted">{nextText}</p>
      <button
        type="button"
        onClick={() => setMode("day")}
        className="absolute bottom-[calc(env(safe-area-inset-bottom)+24px)] rounded-panel border border-line bg-panel px-6 py-3 text-base text-fg shadow-lg active:bg-raised"
      >
        Exit sleep mode
      </button>
    </main>
  );
}
