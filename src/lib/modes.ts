export type ModeId = "day" | "focus" | "night" | "sleep" | "custom";

export type WidgetId = "clock" | "events" | "tasks" | "goals" | "alarm" | "status";

export const ALL_WIDGETS: { id: WidgetId; label: string }[] = [
  { id: "clock", label: "Clock and day progress" },
  { id: "events", label: "Upcoming events" },
  { id: "tasks", label: "Today's tasks" },
  { id: "goals", label: "Active goals" },
  { id: "alarm", label: "Next alarm" },
  { id: "status", label: "System status" },
];

export type ModeConfig = {
  label: string;
  blurb: string;
  widgets: WidgetId[];
  /** Larger clock in quiet modes. */
  bigClock: boolean;
};

export const MODES: Record<ModeId, ModeConfig> = {
  day: {
    label: "Day",
    blurb: "Everything at a glance.",
    widgets: ["clock", "events", "tasks", "goals", "alarm", "status"],
    bigClock: false,
  },
  focus: {
    label: "Focus",
    blurb: "Tasks and goals only.",
    widgets: ["clock", "tasks", "goals"],
    bigClock: false,
  },
  night: {
    label: "Night",
    blurb: "Dim, quiet, clock first.",
    widgets: ["clock", "alarm", "events"],
    bigClock: true,
  },
  sleep: {
    label: "Sleep",
    blurb: "Bedside clock and next alarm.",
    widgets: ["clock", "alarm"],
    bigClock: true,
  },
  custom: {
    label: "Custom",
    blurb: "You choose the widgets.",
    widgets: [],
    bigClock: false,
  },
};

export const MODE_ORDER: ModeId[] = ["day", "focus", "night", "sleep", "custom"];

export type Prefs = {
  mode: ModeId;
  customWidgets: WidgetId[];
};

export const DEFAULT_PREFS: Prefs = {
  mode: "day",
  customWidgets: ["clock", "tasks", "events"],
};

export const PREFS_KEY = "sentinel.prefs.v1";

export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const data = JSON.parse(raw) as Partial<Prefs>;
    const mode = MODE_ORDER.includes(data.mode as ModeId) ? (data.mode as ModeId) : DEFAULT_PREFS.mode;
    const valid = new Set(ALL_WIDGETS.map((w) => w.id));
    const customWidgets = Array.isArray(data.customWidgets)
      ? (data.customWidgets.filter((w) => valid.has(w as WidgetId)) as WidgetId[])
      : DEFAULT_PREFS.customWidgets;
    return { mode, customWidgets };
  } catch {
    return DEFAULT_PREFS;
  }
}
