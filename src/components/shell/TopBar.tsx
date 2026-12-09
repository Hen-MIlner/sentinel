"use client";

import { MODES } from "@/lib/modes";
import { SECTIONS } from "@/lib/sections";
import { StatusDot } from "@/components/ui/Panel";
import { useMode } from "./ModeProvider";
import { useOnline } from "./hooks";

export function TopBar({ index }: { index: number }) {
  const { mode } = useMode();
  const online = useOnline();
  return (
    <header className="flex h-14 items-center justify-between border-b border-line px-5 pt-[env(safe-area-inset-top)]">
      <div className="flex items-baseline gap-3">
        <span className="text-[17px] font-semibold tracking-[0.14em] text-fg">SENTINEL</span>
        <span className="text-sm text-muted">{SECTIONS[index]?.label}</span>
      </div>
      <div className="flex items-center gap-5 text-sm text-muted">
        <span>{MODES[mode].label} mode</span>
        <span className="flex items-center gap-2">
          <StatusDot tone={online ? "ok" : "bad"} />
          {online ? "Online" : "Offline"}
        </span>
      </div>
    </header>
  );
}
