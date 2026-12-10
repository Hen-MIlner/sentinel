"use client";

import { ShieldCheck } from "lucide-react";
import { MODES } from "@/lib/modes";
import { SECTIONS } from "@/lib/sections";
import { StatusDot } from "@/components/ui/Panel";
import { useMode } from "./ModeProvider";
import { useOnline } from "./hooks";

export function TopBar({ index }: { index: number }) {
  const { mode } = useMode();
  const online = useOnline();
  return (
    <header className="relative z-20 flex h-[62px] shrink-0 items-center justify-between border-b border-line/90 bg-ink/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan/20 bg-cyan/10 text-cyan">
          <ShieldCheck size={18} strokeWidth={1.8} />
        </div>
        <div className="flex min-w-0 items-baseline gap-2 sm:gap-3">
          <span className="text-[15px] font-bold tracking-[0.18em] text-fg">SENTINEL</span>
          <span className="hidden text-xs text-muted sm:inline">/ {SECTIONS[index]?.label}</span>
        </div>
      </div>
      <div className="flex items-center gap-3 text-[11px] font-medium text-muted sm:gap-5 sm:text-xs">
        <span className="hidden sm:inline">{MODES[mode].label} mode</span>
        <span className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5">
          <StatusDot tone={online ? "ok" : "bad"} />
          {online ? "SYSTEM ONLINE" : "OFFLINE"}
        </span>
      </div>
    </header>
  );
}
