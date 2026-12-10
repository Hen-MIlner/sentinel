"use client";

import { ALL_WIDGETS, MODES, MODE_ORDER } from "@/lib/modes";
import { Panel } from "@/components/ui/Panel";
import { useMode } from "@/components/shell/ModeProvider";
import { useWakeLock } from "@/components/shell/hooks";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";

export function SettingsSection() {
  const { mode, setMode, customWidgets, toggleCustomWidget } = useMode();
  const wake = useWakeLock();

  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4">
      <Panel title="Operating mode">
        <div role="radiogroup" aria-label="Operating mode" className="grid gap-3 sm:grid-cols-2">
          {MODE_ORDER.map((id) => {
            const selected = id === mode;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMode(id)}
                className={`rounded-panel border px-4 py-4 text-left transition-colors ${
                  selected ? "border-cyan bg-raised" : "border-line active:bg-raised"
                }`}
              >
                <span className="block text-[16px] font-medium text-fg">{MODES[id].label}</span>
                <span className="mt-1 block text-sm text-muted">{MODES[id].blurb}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      {mode === "custom" && (
        <Panel title="Custom mode widgets">
          <ul className="divide-y divide-line">
            {ALL_WIDGETS.map((w) => (
              <li key={w.id}>
                <label className="flex min-h-14 cursor-pointer items-center justify-between text-[15px] text-fg">
                  {w.label}
                  <input
                    type="checkbox"
                    checked={customWidgets.includes(w.id)}
                    onChange={() => toggleCustomWidget(w.id)}
                    className="no-swipe h-6 w-6 accent-[var(--cyan)]"
                  />
                </label>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Display">
        <label className="flex min-h-14 items-center justify-between text-[15px] text-fg">
          <span>
            Keep the screen awake
            <span className="mt-1 block text-sm text-muted">
              {wake.supported
                ? "Asks the browser not to dim or lock the screen while SENTINEL is open. It can't change brightness; use Control Center for that."
                : "This browser doesn't support keeping the screen awake."}
            </span>
          </span>
          <input
            type="checkbox"
            disabled={!wake.supported}
            checked={wake.active}
            onChange={(e) => wake.setActive(e.target.checked)}
            className="no-swipe ml-4 h-6 w-6 shrink-0 accent-[var(--cyan)]"
          />
        </label>
        {wake.error ? <p className="mt-2 text-sm text-bad">{wake.error}</p> : null}
        <p className="mt-3 text-sm text-muted">
          Mode and widget choices are saved to your account and shared across your devices.
        </p>
      </Panel>

      {supabaseConfigured && (
        <Panel title="Account">
          <button
            type="button"
            onClick={async () => {
              await createClient().auth.signOut();
              window.location.assign("/login");
            }}
            className="h-14 rounded-panel border border-line px-6 text-[16px] text-fg active:bg-raised"
          >
            Sign out
          </button>
        </Panel>
      )}
    </div>
  );
}
