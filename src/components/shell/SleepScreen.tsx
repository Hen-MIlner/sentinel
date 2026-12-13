"use client";

import { useEffect, useRef, useState } from "react";
import { useMode } from "./ModeProvider";
import { formatClock, hhmm, nextAlarm, useAlarms } from "@/lib/data/alarms";
import { useNow } from "./hooks";

/** Bedside clock. Tap anywhere to reveal the exit control for a few seconds. */
export function SleepScreen() {
  const now = useNow();
  const { setMode } = useMode();
  const { alarms } = useAlarms();
  const [showControls, setShowControls] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const reveal = () => {
    setShowControls(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShowControls(false), 5000);
  };

  const next = now ? nextAlarm(alarms, now) : null;
  const nextText = next ? `Next alarm ${formatClock(hhmm(next.alarm))}` : "No alarm set";

  const time = now?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) ?? "";

  return (
    <div
      onClick={reveal}
      className="relative flex h-full w-full cursor-default flex-col items-center justify-center bg-black"
    >
      <p className="font-mono text-[22vw] font-light leading-none tabular-nums text-fg lg:text-[16rem]">
        {time}
      </p>
      <p className="mt-8 text-lg text-muted">{nextText}</p>
      {showControls ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMode("day");
          }}
          className="absolute bottom-10 rounded-panel border border-line px-6 py-3 text-base text-fg active:bg-raised"
        >
          Exit sleep mode
        </button>
      ) : null}
    </div>
  );
}
