"use client";

import { useState } from "react";
import { MapPin, Trash2 } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { dayHeading, dayKey, isUpcoming, timeLabel, useEvents } from "@/lib/data/events";
import type { CalendarEvent } from "@/lib/data/types";

const field = "no-swipe h-12 rounded-panel border border-line bg-ink px-3 text-[16px] text-fg placeholder:text-faint";

function todayInput(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function CalendarSection() {
  const { events, loading, error, add, remove } = useEvents();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayInput);
  const [allDay, setAllDay] = useState(false);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("");
  const [location, setLocation] = useState("");
  const [view, setView] = useState<"upcoming" | "past">("upcoming");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const shown = events.filter((e) => (view === "upcoming" ? isUpcoming(e) : !isUpcoming(e))).sort((a, b) =>
    view === "upcoming" ? a.starts_at.localeCompare(b.starts_at) : b.starts_at.localeCompare(a.starts_at),
  );

  const groups: { key: string; heading: string; items: CalendarEvent[] }[] = [];
  for (const e of shown) {
    const key = dayKey(e.starts_at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(e);
    else groups.push({ key, heading: dayHeading(e.starts_at), items: [e] });
  }

  async function submit(ev: React.SyntheticEvent<HTMLFormElement>) {
    ev.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !date || busy) return;
    setBusy(true);
    const ok = await add({ title: trimmed, date, allDay, start, end, location });
    setBusy(false);
    if (ok) {
      setTitle("");
      setEnd("");
      setLocation("");
    }
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4 pb-8">
      <Panel title="Add an event">
        <form onSubmit={submit} className="grid gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="What's happening?"
            aria-label="Event title"
            className={`${field} w-full`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" className={field} />
            {!allDay ? (
              <>
                <input type="time" required value={start} onChange={(e) => setStart(e.target.value)} aria-label="Start time" className={field} />
                <span className="text-muted">to</span>
                <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="End time (optional)" className={field} />
              </>
            ) : null}
            <label className="flex h-12 items-center gap-2 text-[15px] text-fg">
              <input
                type="checkbox"
                checked={allDay}
                onChange={(e) => setAllDay(e.target.checked)}
                className="no-swipe h-6 w-6 accent-[var(--cyan)]"
              />
              All day
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={200}
              placeholder="Location (optional)"
              aria-label="Location"
              className={`${field} min-w-0 flex-1`}
            />
            <button
              type="submit"
              disabled={!title.trim() || busy}
              className="h-12 rounded-panel bg-cyan px-6 text-[16px] font-semibold text-ink disabled:opacity-40 active:opacity-80"
            >
              Add event
            </button>
          </div>
        </form>
      </Panel>

      {error ? (
        <p role="alert" className="rounded-panel border border-bad/40 bg-panel px-4 py-3 text-sm text-bad">
          {error}
        </p>
      ) : null}

      <Panel
        title="Events"
        aside={
          <div role="tablist" className="flex gap-1">
            {(["upcoming", "past"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`h-9 rounded-panel px-3 text-sm capitalize ${view === v ? "bg-raised text-cyan" : "text-muted"}`}
              >
                {v}
              </button>
            ))}
          </div>
        }
      >
        {loading ? (
          <p className="py-2 text-sm text-muted">Loading…</p>
        ) : groups.length === 0 ? (
          <p className="py-2 text-[15px] text-muted">{view === "upcoming" ? "Nothing coming up. Add an event above." : "No past events."}</p>
        ) : (
          <div className="grid gap-5">
            {groups.map((g) => (
              <section key={g.key}>
                <h3 className="text-sm font-medium text-cyan">{g.heading}</h3>
                <ul className="mt-1 divide-y divide-line">
                  {g.items.map((e) => (
                    <li key={e.id} className="flex min-h-[64px] items-center gap-3 py-2">
                      <p className="w-28 shrink-0 font-mono text-sm text-muted">{timeLabel(e)}</p>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[16px] text-fg">{e.title}</p>
                        {e.location ? (
                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
                            <MapPin size={13} /> {e.location}
                          </p>
                        ) : null}
                      </div>
                      {confirmId === e.id ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmId(null);
                              void remove(e.id);
                            }}
                            className="h-11 rounded-panel bg-bad px-4 text-[15px] font-medium text-ink"
                          >
                            Delete
                          </button>
                          <button type="button" onClick={() => setConfirmId(null)} className="h-11 rounded-panel border border-line px-4 text-[15px] text-fg">
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(e.id)}
                          aria-label={`Delete "${e.title}"`}
                          className="flex h-11 w-11 items-center justify-center rounded-panel text-faint active:bg-raised active:text-bad"
                        >
                          <Trash2 size={19} strokeWidth={1.75} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
