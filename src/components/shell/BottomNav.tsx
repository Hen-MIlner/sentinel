"use client";

import { SECTIONS } from "@/lib/sections";

export function BottomNav({ index, onSelect }: { index: number; onSelect: (i: number) => void }) {
  return (
    <nav
      aria-label="Sections"
      className="border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-3xl items-stretch justify-between">
        {SECTIONS.map(({ id, label, Icon }, i) => {
          const active = i === index;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-[72px] w-full flex-col items-center justify-center gap-1 text-[13px] transition-colors ${
                  active ? "text-cyan" : "text-muted active:text-fg"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute top-0 h-[2px] w-10 transition-opacity ${
                    active ? "bg-cyan opacity-100" : "opacity-0"
                  }`}
                />
                <Icon size={22} strokeWidth={1.75} />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
