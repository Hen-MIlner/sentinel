"use client";

import { dayHeading, isUpcoming, timeLabel, useEvents } from "@/lib/data/events";
import { formatClock, hhmm, nextAlarm, repeatLabel, untilLabel, useAlarms } from "@/lib/data/alarms";
import { useNow } from "@/components/shell/hooks";
import { goalPercent, useGoals } from "@/lib/data/goals";
import { dueLabel, useTasks } from "@/lib/data/tasks";

export function TasksWidget() {
  const { tasks, loading, error } = useTasks();
  const open = tasks.filter((t) => !t.completed_at);

  if (loading) return <p className="py-1 text-sm text-muted">Loading…</p>;
  if (error) return <p className="py-1 text-sm text-bad">{error}</p>;
  if (open.length === 0) {
    return <p className="py-1 text-sm text-muted">Nothing open. Add tasks in the Tasks section.</p>;
  }
  return (
    <div>
      <ul className="divide-y divide-line/80">
        {open.slice(0, 5).map((t) => {
          const due = dueLabel(t.due_at, false);
          return (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0 truncate text-fg">{t.title}</span>
              {due ? <span className={`shrink-0 ${due.overdue ? "text-bad" : "text-muted"}`}>{due.text}</span> : null}
            </li>
          );
        })}
      </ul>
      {open.length > 5 ? <p className="pt-2 text-xs text-muted">+{open.length - 5} more</p> : null}
    </div>
  );
}

export function GoalsWidget() {
  const { goals, loading, error } = useGoals();
  const active = goals.filter((g) => g.status === "active");

  if (loading) return <p className="py-1 text-sm text-muted">Loading…</p>;
  if (error) return <p className="py-1 text-sm text-bad">{error}</p>;
  if (active.length === 0) {
    return <p className="py-1 text-sm text-muted">No active goals. Add one in the Goals section.</p>;
  }
  return (
    <ul className="grid gap-4">
      {active.slice(0, 4).map((g) => {
        const pct = goalPercent(g);
        return (
          <li key={g.id}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-fg">{g.title}</span>
              {pct !== null ? <span className="shrink-0 font-mono text-muted">{pct}%</span> : null}
            </div>
            {pct !== null ? (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan to-blue" style={{ width: `${pct}%` }} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function EventsWidget() {
  const { events, loading, error } = useEvents();
  const next = events.filter(isUpcoming).slice(0, 4);

  if (loading) return <p className="py-1 text-sm text-muted">Loading…</p>;
  if (error) return <p className="py-1 text-sm text-bad">{error}</p>;
  if (next.length === 0) {
    return <p className="py-1 text-sm text-muted">Nothing coming up. Add events in the Calendar section.</p>;
  }
  return (
    <ul className="divide-y divide-line/80">
      {next.map((e) => (
        <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <span className="min-w-0 truncate text-fg">{e.title}</span>
          <span className="shrink-0 text-right text-muted">
            {dayHeading(e.starts_at)} · {timeLabel(e).split(" – ")[0]}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function NextAlarmWidget() {
  const { alarms, loading, error } = useAlarms();
  const now = useNow();
  if (loading) return <p className="py-1 text-sm text-muted">Loading…</p>;
  if (error) return <p className="py-1 text-sm text-bad">{error}</p>;
  const next = now ? nextAlarm(alarms, now) : null;
  if (!next) return <p className="py-1 text-sm text-muted">No alarm is switched on. Add one in the Alarms section.</p>;
  return (
    <div>
      <p className="font-mono text-4xl font-light tabular-nums text-fg">{formatClock(hhmm(next.alarm))}</p>
      <p className="mt-1 text-sm text-muted">
        {next.alarm.label} · {repeatLabel(next.alarm.repeat_days)} · {untilLabel(next.at, now ?? new Date())}
      </p>
    </div>
  );
}
