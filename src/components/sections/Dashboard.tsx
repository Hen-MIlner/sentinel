"use client";

import { MODES } from "@/lib/modes";
import { EmptyState, Panel, StatusDot } from "@/components/ui/Panel";
import { useMode } from "@/components/shell/ModeProvider";
import { useDbStatus, useNow, useOnline, useStandalone } from "@/components/shell/hooks";

function greeting(h: number): string {
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function ClockPanel({ big }: { big: boolean }) {
  const now = useNow();
  const time = now?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) ?? "";
  const date =
    now?.toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) ?? "";
  const seconds = now ? String(now.getSeconds()).padStart(2, "0") : "";
  const elapsed = now ? (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400 : 0;

  return (
    <section className="rounded-panel border border-line bg-panel px-6 pb-6 pt-5">
      <p className="text-[15px] text-muted">{now ? greeting(now.getHours()) : "\u00a0"}</p>
      <p
        className={`mt-2 font-mono font-light leading-none tabular-nums text-fg ${
          big ? "text-[7rem] lg:text-[9rem]" : "text-[5.5rem] lg:text-[6.5rem]"
        }`}
      >
        {time}
        <span className="ml-2 align-top text-2xl text-faint">{seconds}</span>
      </p>
      <p className="mt-3 text-[17px] text-fg">{date}</p>
      <div className="mt-6">
        <div className="h-[3px] w-full bg-line" role="presentation">
          <div className="h-full bg-cyan transition-[width] duration-1000 ease-linear" style={{ width: `${elapsed * 100}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">{Math.round(elapsed * 100)}% of today has passed</p>
      </div>
    </section>
  );
}

function StatusPanel() {
  const online = useOnline();
  const standalone = useStandalone();
  const { mode } = useMode();
  const db = useDbStatus();
  const dbRow: { value: string; tone: "ok" | "warn" | "bad" | "idle" } = {
    checking: { value: "Checking…", tone: "idle" as const },
    connected: { value: "Connected", tone: "ok" as const },
    error: { value: "Unreachable", tone: "bad" as const },
    unconfigured: { value: "Not configured", tone: "warn" as const },
  }[db];
  const rows: { label: string; value: string; tone: "ok" | "warn" | "bad" | "idle" }[] = [
    { label: "Connection", value: online ? "Online" : "Offline", tone: online ? "ok" : "bad" },
    { label: "Display", value: standalone ? "Installed app" : "Browser tab", tone: standalone ? "ok" : "idle" },
    { label: "Operating mode", value: MODES[mode].label, tone: "ok" },
    { label: "Database", ...dbRow },
    { label: "AI assistant", value: "Not connected yet", tone: "idle" },
  ];
  return (
    <Panel title="System status">
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between py-2.5 text-[15px]">
            <span className="text-muted">{r.label}</span>
            <span className="flex items-center gap-2 text-fg">
              <StatusDot tone={r.tone} />
              {r.value}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Dashboard() {
  const { isVisible, bigClock } = useMode();

  const left = [
    isVisible("clock") && <ClockPanel key="clock" big={bigClock} />,
    isVisible("alarm") && (
      <Panel key="alarm" title="Next alarm">
        <EmptyState title="No alarm set" detail="Alarms you create in the Alarms section will show here." />
      </Panel>
    ),
  ].filter(Boolean);

  const right = [
    isVisible("events") && (
      <Panel key="events" title="Upcoming events">
        <EmptyState title="No events yet" detail="Calendar events will appear here once the calendar is connected." />
      </Panel>
    ),
    isVisible("tasks") && (
      <Panel key="tasks" title="Today's tasks">
        <EmptyState title="No tasks yet" detail="Tasks will appear here once the database is connected." />
      </Panel>
    ),
    isVisible("goals") && (
      <Panel key="goals" title="Active goals">
        <EmptyState title="No goals yet" detail="Goals and their progress will appear here once the database is connected." />
      </Panel>
    ),
    isVisible("status") && <StatusPanel key="status" />,
  ].filter(Boolean);

  const both = left.length > 0 && right.length > 0;

  return (
    <div className={`grid gap-4 p-4 ${both ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""}`}>
      {left.length > 0 && <div className="flex flex-col gap-4">{left}</div>}
      {right.length > 0 && <div className="flex flex-col gap-4">{right}</div>}
      {left.length === 0 && right.length === 0 && (
        <p className="p-6 text-muted">No widgets selected. Choose some in Settings.</p>
      )}
    </div>
  );
}
