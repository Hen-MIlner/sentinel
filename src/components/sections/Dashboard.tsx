"use client";

import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Command,
  Cpu,
  ListTodo,
  Moon,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { MODES } from "@/lib/modes";
import { EmptyState, Panel, StatusDot } from "@/components/ui/Panel";
import { useMode } from "@/components/shell/ModeProvider";
import { useDbStatus, useNow, useOnline, useStandalone } from "@/components/shell/hooks";

function greeting(hour: number): string {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function ClockPanel({ big }: { big: boolean }) {
  const now = useNow();
  const time = now?.toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit", hour12: false }) ?? "--:--";
  const date = now?.toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }) ?? "Loading date…";
  const seconds = now ? String(now.getSeconds()).padStart(2, "0") : "00";
  const elapsed = now ? (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400 : 0;

  return (
    <section className="sentinel-hero relative isolate overflow-hidden rounded-[26px] border border-line p-6 sm:p-8">
      <div className="hero-orb hero-orb-one" />
      <div className="hero-orb hero-orb-two" />
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_12px_var(--cyan)]" />
            Personal command centre
          </div>
          <p className="text-base text-muted">{now ? greeting(now.getHours()) : "Welcome"}</p>
          <p className={`mt-3 font-mono font-light leading-none tracking-[-0.075em] text-fg tabular-nums ${big ? "text-[clamp(4.5rem,12vw,8.5rem)]" : "text-[clamp(3.5rem,9vw,6rem)]"}`}>
            {time}<span className="ml-2 align-top text-xl tracking-normal text-faint sm:text-2xl">{seconds}</span>
          </p>
          <p className="mt-4 text-sm text-muted sm:text-base">{date}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/20 p-3 text-cyan backdrop-blur-sm">
          <Command size={22} strokeWidth={1.6} />
        </div>
      </div>
      <div className="relative z-10 mt-8">
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>Day progress</span>
          <span className="font-mono text-fg">{Math.round(elapsed * 100)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan to-blue transition-[width] duration-1000" style={{ width: `${elapsed * 100}%` }} />
        </div>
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
    checking: { value: "Checking", tone: "idle" as const },
    connected: { value: "Connected", tone: "ok" as const },
    error: { value: "Unreachable", tone: "bad" as const },
    unconfigured: { value: "Not configured", tone: "warn" as const },
  }[db];
  const rows: { label: string; value: string; tone: "ok" | "warn" | "bad" | "idle" }[] = [
    { label: "Network", value: online ? "Online" : "Offline", tone: online ? "ok" : "bad" },
    { label: "Display", value: standalone ? "Installed app" : "Browser", tone: standalone ? "ok" : "idle" },
    { label: "Operating mode", value: MODES[mode].label, tone: "ok" },
    { label: "Database", ...dbRow },
    { label: "AI assistant", value: "Not connected", tone: "idle" },
  ];

  return (
    <Panel title="System health" aside={<span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.15em]"><Activity size={13} /> Live checks</span>}>
      <ul className="divide-y divide-line/80">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span className="text-muted">{row.label}</span>
            <span className="flex items-center gap-2 text-fg"><StatusDot tone={row.tone} />{row.value}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function QuickCard({ icon: Icon, label, detail, accent }: {
  icon: typeof CalendarDays;
  label: string;
  detail: string;
  accent: string;
}) {
  return (
    <div className="group rounded-2xl border border-line bg-panel/80 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan/40 hover:bg-raised sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className={`rounded-xl border border-white/5 p-2.5 ${accent}`}><Icon size={19} strokeWidth={1.7} /></div>
        <ArrowUpRight size={16} className="text-faint transition-colors group-hover:text-cyan" />
      </div>
      <p className="mt-5 text-sm font-semibold text-fg">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{detail}</p>
    </div>
  );
}

export function Dashboard() {
  const { isVisible, bigClock } = useMode();
  const now = useNow();
  const shortDate = now?.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" }) ?? "Today";

  const left = [
    isVisible("clock") && <ClockPanel key="clock" big={bigClock} />,
    isVisible("alarm") && (
      <Panel key="alarm" title="Next alarm" aside={<Clock3 size={14} className="text-muted" />}>
        <EmptyState title="No alarm scheduled" detail="Your next alarm will appear here when Alarm Centre is connected." />
      </Panel>
    ),
  ].filter(Boolean);

  const right = [
    isVisible("events") && (
      <Panel key="events" title="Coming up" aside={<span className="font-mono text-xs">{shortDate}</span>}>
        <div className="flex items-start gap-3 py-1">
          <div className="rounded-xl bg-cyan/10 p-2.5 text-cyan"><CalendarDays size={18} /></div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-fg">Your schedule, at a glance</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Calendar events will appear here once your calendar is connected.</p>
          </div>
        </div>
      </Panel>
    ),
    isVisible("tasks") && (
      <Panel key="tasks" title="Today's priorities" aside={<ListTodo size={15} className="text-muted" />}>
        <div className="flex items-start gap-3 py-1">
          <div className="rounded-xl bg-blue/10 p-2.5 text-blue"><CheckCircle2 size={18} /></div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-fg">Ready when you are</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Tasks will show here when task management is connected.</p>
          </div>
        </div>
      </Panel>
    ),
    isVisible("goals") && (
      <Panel key="goals" title="Goals in motion" aside={<Target size={15} className="text-muted" />}>
        <div className="flex items-start gap-3 py-1">
          <div className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-300"><Zap size={18} /></div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-fg">Make progress visible</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">Your active goals and progress will appear here.</p>
          </div>
        </div>
      </Panel>
    ),
    isVisible("status") && <StatusPanel key="status" />,
  ].filter(Boolean);

  return (
    <div className="sentinel-dashboard mx-auto w-full max-w-[1600px] space-y-5 p-4 pb-8 sm:space-y-6 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan">SENTINEL / OVERVIEW</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Command centre</h1>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-2 text-xs text-muted">
          <Sparkles size={14} className="text-cyan" /> Your day, in one place
        </div>
      </div>

      {left.length > 0 || right.length > 0 ? (
        <div className={`grid gap-5 ${left.length && right.length ? "xl:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)]" : ""}`}>
          {left.length > 0 && <div className="flex min-w-0 flex-col gap-5">{left}</div>}
          {right.length > 0 && <div className="flex min-w-0 flex-col gap-5">{right}</div>}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-6 text-sm text-muted">No dashboard widgets selected. Choose some in Settings.</p>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Navigation shortcuts</p>
            <h2 className="mt-1 text-lg font-semibold text-fg">Your command modules</h2>
          </div>
          <Cpu size={18} className="text-faint" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <QuickCard icon={ListTodo} label="Tasks" detail="Capture and organise what needs doing." accent="bg-blue/10 text-blue" />
          <QuickCard icon={Target} label="Goals" detail="Keep longer-term progress in view." accent="bg-emerald-400/10 text-emerald-300" />
          <QuickCard icon={CalendarDays} label="Calendar" detail="See dates, events and what is coming up." accent="bg-cyan/10 text-cyan" />
          <QuickCard icon={Moon} label="Alarm centre" detail="Plan reminders and your daily routine." accent="bg-violet-400/10 text-violet-300" />
        </div>
      </section>

      <div className="flex items-center justify-between border-t border-line pt-4 text-[11px] text-faint">
        <span className="font-mono tracking-[0.14em]">SNTL / PERSONAL SYSTEM</span>
        <span className="flex items-center gap-1.5"><Activity size={12} /> Built for focus</span>
      </div>
    </div>
  );
}
