"use client";

import { SECTIONS } from "@/lib/sections";

export function BottomNav({ index, onSelect }: { index: number; onSelect: (i: number) => void }) {
  return (
    <nav aria-label="Sections" className="relative z-20 shrink-0 border-t border-line bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <ul className="mx-auto flex max-w-4xl items-stretch justify-between px-1 sm:px-4">
        {SECTIONS.map(({ id, label, Icon }, i) => {
          const active = i === index;
          return (
            <li key={id} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-[70px] w-full flex-col items-center justify-center gap-1.5 px-1 text-[10px] font-medium transition-colors sm:h-[76px] sm:text-xs ${active ? "text-cyan" : "text-muted hover:text-fg active:text-fg"}`}
              >
                <span className={`absolute top-0 h-[2px] w-9 rounded-full transition-all ${active ? "bg-cyan shadow-[0_0_12px_var(--cyan)]" : "bg-transparent"}`} />
                <span className={`flex h-8 w-9 items-center justify-center rounded-xl transition-colors ${active ? "bg-cyan/10" : ""}`}>
                  <Icon size={20} strokeWidth={active ? 2.1 : 1.7} />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
