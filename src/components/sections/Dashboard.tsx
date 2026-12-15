"use client";

import {
  Activity,
  CalendarDays,
  Clock3,
  ListTodo,
  Moon,
  Sparkles,
  Sun,
  Target,
  Zap,
} from "lucide-react";
import { Panel, StatusDot } from "@/components/ui/Panel";
import { useMode } from "@/components/shell/ModeProvider";
import {
  EventsWidget,
  GoalsWidget,
  NextAlarmWidget,
  TasksWidget,
} from "@/components/sections/DashboardWidgets";
import {
  useAiStatus,
  useDbStatus,
  useNow,
  useOnline,
  useStandalone,
} from "@/components/shell/hooks";
import type { ModeId } from "@/lib/modes";

function greeting(hour: number): string {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function ClockPanel({ big }: { big: boolean }) {
  const now = useNow();
  const time =
    now?.toLocaleTimeString("en-AU", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }) ?? "--:--";
  const date =
    now?.toLocaleDateString("en-AU", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }) ?? "Loading date…";
  const seconds = now ? String(now.getSeconds()).padStart(2, "0") : "00";
  const progress = now
    ? (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400
    : 0;

  return (
    <section className="sentinel-hero relative isolate overflow-hidden rounded-[26px] border border-line p-6 sm:p-8">
      <div className="hero-orb hero-orb-one" />
      <div className="hero-orb hero-orb-two" />
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_12px_var(--cyan)]" />
            PERSONAL COMMAND CENTRE
          </div>
          <p className="text-base text-muted">
            {now ? greeting(now.getHours()) : "Welcome"}
          </p>
          <p
            className={`mt-2 font-mono font-light leading-none tracking-[-0.075em] text-fg tabular-nums ${big ? "text-[clamp(4.5rem,12vw,8.5rem)]" : "text-[clamp(4rem,9vw,6.5rem)]"}`}
          >
            {time}
            <span className="ml-2 align-top text-xl tracking-normal text-faint sm:text-2xl">
              {seconds}
            </span>
          </p>
          <p className="mt-4 text-sm text-muted sm:text-base">{date}</p>
        </div>
        <div className="hidden rounded-2xl border border-cyan/20 bg-cyan/5 p-3 text-cyan sm:block">
          <Sparkles size={22} strokeWidth={1.6} />
        </div>
      </div>
      <div className="relative z-10 mt-8">
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>Day progress</span>
          <span className="font-mono text-fg">{Math.round(progress * 100)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan to-blue transition-[width] duration-1000"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}

function ModeControls() {
  const { mode, setMode } = useMode();
  const modes: { id: ModeId; label: string; Icon: typeof Sun }[] = [
    { id: "day", label: "Day", Icon: Sun },
    { id: "focus", label: "Focus", Icon: Target },
    { id: "night", label: "Night", Icon: Moon },
    { id: "sleep", label: "Sleep", Icon: Zap },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
        Modes
      </span>
      {modes.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setMode(id)}
          aria-pressed={mode === id}
          className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors ${mode === id ? "border-cyan/40 bg-cyan/10 text-cyan" : "border-line bg-panel text-muted hover:border-cyan/30 hover:text-fg"}`}
        >
          <Icon size={14} />
          {label}
        </button>
      ))}
    </div>
  );
}

function StatusPanel() {
  const online = useOnline();
  const standalone = useStandalone();
  const { mode } = useMode();
  const db = useDbStatus();
  const ai = useAiStatus();

  const aiStatus = {
    checking: { value: "Checking", tone: "idle" as const },
    ready: { value: "Ready", tone: "ok" as const },
    "not-set-up": { value: "Needs API key", tone: "warn" as const },
    error: { value: "Unreachable", tone: "bad" as const },
  }[ai];
  const dbStatus = {
    checking: { value: "Checking", tone: "idle" as const },
    connected: { value: "Connected", tone: "ok" as const },
    error: { value: "Unreachable", tone: "bad" as const },
    unconfigured: { value: "Not configured", tone: "warn" as const },
  }[db];

  const rows = [
    {
      label: "Network",
      value: online ? "Online" : "Offline",
      tone: online ? ("ok" as const) : ("bad" as const),
    },
    {
      label: "Display",
      value: standalone ? "Installed app" : "Browser",
      tone: standalone ? ("ok" as const) : ("idle" as const),
    },
    {
      label: "Mode",
      value: mode.charAt(0).toUpperCase() + mode.slice(1),
      tone: "ok" as const,
    },
    { label: "Database", ...dbStatus },
    { label: "AI assistant", ...aiStatus },
  ];

  return (
    <Panel
      title="System health"
      aside={
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em]">
          <Activity size={13} /> Live
        </span>
      }
    >
      <ul className="divide-y divide-line/80">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <span className="text-muted">{row.label}</span>
            <span className="flex items-center gap-2 text-fg">
              <StatusDot tone={row.tone} />
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Dashboard() {
  const { isVisible, bigClock } = useMode();
  const now = useNow();
  const shortDate =
    now?.toLocaleDateString("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
    }) ?? "Today";

  return (
    <div className="sentinel-dashboard mx-auto w-full max-w-[1600px] space-y-5 p-4 pb-8 sm:space-y-6 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan">
            SENTINEL / OVERVIEW
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
            Command centre
          </h1>
          <p className="mt-1 text-sm text-muted">
            Your day, priorities and systems in one place.
          </p>
        </div>
        <div className="hidden items-center gap-2 pb-1 text-xs text-muted md:flex">
          <span className="h-2 w-2 rounded-full bg-ok" />
          Personal system active
        </div>
      </div>

      <ModeControls />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {isVisible("clock") && <ClockPanel big={bigClock} />}
          {isVisible("alarm") && (
            <Panel title="Next alarm" aside={<Clock3 size={14} className="text-muted" />}>
              <NextAlarmWidget />
            </Panel>
          )}
          {isVisible("status") && <StatusPanel />}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {isVisible("events") && (
            <Panel
              title="Coming up"
              aside={
                <span className="flex items-center gap-2 font-mono text-xs">
                  <CalendarDays size={13} />
                  {shortDate}
                </span>
              }
            >
              <EventsWidget />
            </Panel>
          )}
          {isVisible("tasks") && (
            <Panel title="Today's priorities" aside={<ListTodo size={15} className="text-muted" />}>
              <TasksWidget />
            </Panel>
          )}
          {isVisible("goals") && (
            <Panel title="Goals in motion" aside={<Target size={15} className="text-muted" />}>
              <GoalsWidget />
            </Panel>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-line pt-4 text-[11px] text-faint">
        <span className="font-mono tracking-[0.14em]">SNTL / PERSONAL SYSTEM</span>
        <span className="flex items-center gap-1.5">
          <Activity size={12} /> All your essentials, at a glance
        </span>
      </div>
    </div>
  );
}
