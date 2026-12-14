"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import {
  DAY_LETTER,
  DAY_SHORT,
  WEEK_ORDER,
  formatClock,
  hhmm,
  nextAlarm,
  repeatLabel,
  clockUrl,
  untilLabel,
  useAlarms,
} from "@/lib/data/alarms";
import { useNow } from "@/components/shell/hooks";

const field = "no-swipe h-12 rounded-panel border border-line bg-ink px-3 text-[16px] text-fg";
const SNOOZE_OPTIONS = [5, 9, 10, 15];

export function AlarmSection() {
  const { alarms, loading, error, add, setEnabled, remove } = useAlarms();
  const now = useNow();
  const [time, setTime] = useState("07:00");
  const [label, setLabel] = useState("");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [snooze, setSnooze] = useState(9);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const next = now ? nextAlarm(alarms, now) : null;

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!time || busy) return;
    setBusy(true);
    const ok = await add({ time, label, days, snooze });
    setBusy(false);
    if (ok) setLabel("");
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4 pb-8">
      <Panel title="Next alarm">
        {next ? (
          <div>
            <p className="font-mono text-5xl font-light tabular-nums text-fg">{formatClock(hhmm(next.alarm))}</p>
            <p className="mt-2 text-[15px] text-muted">
              {next.alarm.label} · {untilLabel(next.at, now ?? new Date())}
            </p>
          </div>
        ) : (
          <p className="py-1 text-[15px] text-muted">{loading ? "Loading…" : "No alarm is switched on."}</p>
        )}
        <p className="mt-4 text-sm leading-relaxed text-muted">
          SENTINEL alarms only ring while this page is open and the screen is awake. For an alarm that has to wake you,
          use <span className="text-fg">Open in Clock</span> on an alarm below, which asks your tablet's Clock app to create it.
        </p>
      </Panel>

      <Panel title="New alarm">
        <form onSubmit={submit} className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label="Alarm time"
              className={`${field} h-16 text-2xl`}
            />
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={100}
              placeholder="Label (optional)"
              aria-label="Label"
              className={`${field} min-w-0 flex-1 placeholder:text-faint`}
            />
          </div>

          <div>
            <div role="group" aria-label="Repeat on" className="flex flex-wrap gap-2">
              {WEEK_ORDER.map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    aria-label={DAY_SHORT[d]}
                    onClick={() => toggleDay(d)}
                    className={`h-12 w-12 rounded-full border text-[15px] ${on ? "border-cyan bg-raised text-cyan" : "border-line text-muted active:bg-raised"}`}
                  >
                    {DAY_LETTER[d]}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              {[
                { label: "Weekdays", value: [1, 2, 3, 4, 5] },
                { label: "Every day", value: [0, 1, 2, 3, 4, 5, 6] },
                { label: "Once", value: [] as number[] },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setDays(p.value)}
                  className="h-10 rounded-panel border border-line px-3 text-muted active:bg-raised"
                >
                  {p.label}
                </button>
              ))}
              <span className="ml-1 self-center text-muted">{repeatLabel(days)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-[15px] text-muted">
              Snooze
              <select
                value={snooze}
                onChange={(e) => setSnooze(Number(e.target.value))}
                className={`${field} h-12`}
                aria-label="Snooze minutes"
              >
                {SNOOZE_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="ml-auto h-12 rounded-panel bg-cyan px-6 text-[16px] font-semibold text-ink disabled:opacity-40 active:opacity-80"
            >
              Add alarm
            </button>
          </div>
        </form>
      </Panel>

      {error ? (
        <p role="alert" className="rounded-panel border border-bad/40 bg-panel px-4 py-3 text-sm text-bad">
          {error}
        </p>
      ) : null}

      <Panel title="Your alarms" aside={`${alarms.filter((a) => a.enabled).length} on`}>
        {loading ? (
          <p className="py-2 text-sm text-muted">Loading…</p>
        ) : alarms.length === 0 ? (
          <p className="py-2 text-[15px] text-muted">No alarms yet. Add one above.</p>
        ) : (
          <ul className="divide-y divide-line">
            {alarms.map((a) => (
              <li key={a.id} className="py-4">
                <div className="flex items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <p className={`font-mono text-4xl font-light tabular-nums ${a.enabled ? "text-fg" : "text-faint"}`}>
                      {formatClock(hhmm(a))}
                    </p>
                    <p className="mt-1 truncate text-sm text-muted">
                      {a.label} · {repeatLabel(a.repeat_days)} · snooze {a.snooze_minutes} min
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={a.enabled}
                    aria-label={`${a.enabled ? "Switch off" : "Switch on"} ${a.label} at ${formatClock(hhmm(a))}`}
                    onClick={() => void setEnabled(a.id, !a.enabled)}
                    className={`relative h-9 w-16 shrink-0 rounded-full border transition-colors ${a.enabled ? "border-cyan bg-cyan/20" : "border-line bg-ink"}`}
                  >
                    <span
                      className={`absolute top-1 h-6 w-6 rounded-full transition-all ${a.enabled ? "left-8 bg-cyan" : "left-1 bg-faint"}`}
                    />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a
                    href={clockUrl(a)}
                    className="flex h-11 items-center rounded-panel border border-line px-4 text-[15px] text-cyan active:bg-raised"
                  >
                    Open in Clock
                  </a>
                  {confirmId === a.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(null);
                          void remove(a.id);
                        }}
                        className="h-11 rounded-panel bg-bad px-4 text-[15px] font-medium text-ink"
                      >
                        Delete
                      </button>
                      <button type="button" onClick={() => setConfirmId(null)} className="h-11 rounded-panel border border-line px-4 text-[15px] text-fg">
                        Keep
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(a.id)}
                      aria-label={`Delete alarm ${a.label}`}
                      className="flex h-11 w-11 items-center justify-center rounded-panel text-faint active:bg-raised active:text-bad"
                    >
                      <Trash2 size={19} strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="If Open in Clock doesn't work">
        <div className="space-y-3 text-sm leading-relaxed text-muted">
          <p>
            A website can't set alarms itself. The Open in Clock button asks Android to create one in your Clock app. That
            works on many tablets, but it depends on your Clock app, and I can't promise it on every Samsung.
          </p>
          <p>
            Repeat days can't be sent this way, so a repeating alarm opens as a single one and you set the days in the Clock
            app. If nothing happens when you tap it, create the alarm in the Clock app yourself using the time and days
            shown on the alarm here.
          </p>
        </div>
      </Panel>
    </div>
  );
}
