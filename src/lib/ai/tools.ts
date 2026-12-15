import type { SupabaseClient } from "@supabase/supabase-js";
import type { ToolSpec } from "./deepseek";
import { DATE_RE, TIME_RE, describeInstant, localDate, zonedToUtcISO } from "./time";

/**
 * Tools the assistant may call. They run with the signed-in user's own database session,
 * so Row Level Security means the assistant can only ever touch that user's rows.
 * There are deliberately no delete tools.
 */

export type ToolContext = { supabase: SupabaseClient; tz: string };
export type ToolOutcome = { result: unknown; action?: { tool: string; ok: boolean; summary: string } };

const PRIORITIES = ["low", "medium", "high"] as const;
const MODES = ["day", "focus", "night", "sleep", "custom"] as const;

export const TOOL_SPECS: ToolSpec[] = [
  {
    type: "function",
    function: {
      name: "set_mode",
      description: "Change SENTINEL's active operating mode immediately. Use this for commands like turn on sleep mode, focus mode, night mode, or return to day mode. This changes the actual dashboard mode.",
      parameters: {
        type: "object",
        properties: {
          mode: { type: "string", enum: [...MODES], description: "The mode to activate." },
        },
        required: ["mode"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Add a task to the user's task list.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Short task title" },
          priority: { type: "string", enum: [...PRIORITIES] },
          due_date: { type: "string", description: "Optional due date, YYYY-MM-DD" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "complete_task",
      description: "Mark an open task as done. Matches the task by words in its title.",
      parameters: {
        type: "object",
        properties: { title_contains: { type: "string" } },
        required: ["title_contains"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_tasks",
      description: "List the user's open tasks.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "create_event",
      description:
        "Create and save an event directly to SENTINEL's Calendar. Use the user's local date (YYYY-MM-DD) and 24-hour times (HH:MM). For a timed event, start_time is required; end_time is optional and must not be invented. For an all-day event set all_day true and omit times. Only call when the user clearly wants the event added.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          date: { type: "string", description: "YYYY-MM-DD" },
          start_time: { type: "string", description: "HH:MM, 24-hour" },
          end_time: { type: "string", description: "HH:MM, 24-hour, optional" },
          all_day: { type: "boolean" },
          location: { type: "string" },
        },
        required: ["title", "date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_events",
      description: "List upcoming calendar events.",
      parameters: {
        type: "object",
        properties: { days_ahead: { type: "integer", description: "How many days ahead to look. Default 7, max 60." } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_goal",
      description: "Add a goal, optionally with a numeric target and unit.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          target: { type: "number", description: "Optional positive target number" },
          unit: { type: "string", description: "Optional unit, e.g. sales" },
        },
        required: ["title"],
      },
    },
  },
];

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= 1 && t.length <= max ? t : null;
}

function fail(tool: string, message: string): ToolOutcome {
  return { result: { error: message }, action: { tool, ok: false, summary: message } };
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function runTool(name: string, rawArgs: string, ctx: ToolContext): Promise<ToolOutcome> {
  let args: Record<string, unknown>;
  try {
    const parsed: unknown = rawArgs ? JSON.parse(rawArgs) : {};
    args = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return fail(name, "The tool arguments were not valid JSON.");
  }
  const { supabase, tz } = ctx;

  switch (name) {
    case "set_mode": {
      const mode = typeof args.mode === "string" && MODES.includes(args.mode as (typeof MODES)[number])
        ? (args.mode as (typeof MODES)[number])
        : null;
      if (!mode) return fail(name, "Choose a valid mode: day, focus, night, sleep or custom.");
      const { error } = await supabase
        .from("user_preferences")
        .update({ mode })
        .not("user_id", "is", null);
      if (error) return fail(name, "The operating mode could not be changed.");
      const labels: Record<(typeof MODES)[number], string> = {
        day: "Day", focus: "Focus", night: "Night", sleep: "Sleep", custom: "Custom",
      };
      return {
        result: { ok: true, mode },
        action: { tool: name, ok: true, summary: `Switched to ${labels[mode]} mode` },
      };
    }

    case "create_task": {
      const title = str(args.title, 300);
      if (!title) return fail(name, "A task needs a title (up to 300 characters).");
      const priority = PRIORITIES.includes(args.priority as (typeof PRIORITIES)[number]) ? (args.priority as string) : "medium";
      let due_at: string | null = null;
      if (args.due_date !== undefined && args.due_date !== null && args.due_date !== "") {
        due_at = typeof args.due_date === "string" ? zonedToUtcISO(args.due_date, "23:59", tz) : null;
        if (!due_at) return fail(name, "The due date must be a real date in YYYY-MM-DD form.");
      }
      const { error } = await supabase.from("tasks").insert({ title, priority, due_at });
      if (error) return fail(name, "The task could not be saved.");
      const when = due_at ? `, due ${describeInstant(due_at, tz, true).replace(", all day", "")}` : "";
      return { result: { ok: true, title, priority, due: due_at }, action: { tool: name, ok: true, summary: `Task added: ${title}${when}` } };
    }

    case "complete_task": {
      const q = str(args.title_contains, 100);
      if (!q) return fail(name, "Say which task to complete.");
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title")
        .is("completed_at", null)
        .ilike("title", `%${escapeLike(q)}%`)
        .limit(5);
      if (error) return fail(name, "Couldn't look up that task.");
      if (!data || data.length === 0) return fail(name, `No open task matches "${q}".`);
      if (data.length > 1) {
        return { result: { ok: false, ambiguous: true, matches: data.map((t) => t.title) } };
      }
      const task = data[0] as { id: string; title: string };
      const { error: upErr } = await supabase.from("tasks").update({ completed_at: new Date().toISOString() }).eq("id", task.id);
      if (upErr) return fail(name, "The task could not be updated.");
      return { result: { ok: true, title: task.title }, action: { tool: name, ok: true, summary: `Task completed: ${task.title}` } };
    }

    case "list_tasks": {
      const { data, error } = await supabase
        .from("tasks")
        .select("title, priority, due_at")
        .is("completed_at", null)
        .order("due_at", { ascending: true, nullsFirst: false })
        .limit(25);
      if (error) return fail(name, "Couldn't load tasks.");
      return {
        result: (data ?? []).map((t) => ({
          title: t.title,
          priority: t.priority,
          due: t.due_at ? describeInstant(t.due_at as string, tz, true).replace(", all day", "") : null,
        })),
      };
    }

    case "create_event": {
      const title = str(args.title, 200);
      if (!title) return fail(name, "An event needs a title (up to 200 characters).");
      const date = typeof args.date === "string" ? args.date : "";
      if (!DATE_RE.test(date)) return fail(name, "The event date must be in YYYY-MM-DD form.");
      const allDay = args.all_day === true;
      const location = str(args.location, 200);
      let starts: string | null;
      let ends: string | null = null;
      if (allDay) {
        starts = zonedToUtcISO(date, "00:00", tz);
      } else {
        const start = typeof args.start_time === "string" ? args.start_time : "";
        if (!TIME_RE.test(start)) return fail(name, "A timed event needs a start time in HH:MM. Ask the user for the time, or make it all-day if they want.");
        starts = zonedToUtcISO(date, start, tz);
        if (typeof args.end_time === "string" && args.end_time !== "") {
          if (!TIME_RE.test(args.end_time)) return fail(name, "The end time must be HH:MM.");
          ends = zonedToUtcISO(date, args.end_time, tz);
          if (starts && ends && ends < starts) return fail(name, "The end time can't be before the start time.");
        }
      }
      if (!starts) return fail(name, "That isn't a real date.");
      const { error } = await supabase
        .from("events")
        .insert({ title, location, starts_at: starts, ends_at: ends, all_day: allDay, source: "ai" });
      if (error) return fail(name, "The event could not be saved.");
      return {
        result: { ok: true, title, when: describeInstant(starts, tz, allDay) },
        action: { tool: name, ok: true, summary: `Event added: ${title}, ${describeInstant(starts, tz, allDay)}` },
      };
    }

    case "list_events": {
      const days = Math.min(60, Math.max(1, Number.isInteger(args.days_ahead) ? (args.days_ahead as number) : 7));
      const from = zonedToUtcISO(localDate(tz), "00:00", tz);
      const to = zonedToUtcISO(localDate(tz, days + 1), "00:00", tz);
      if (!from || !to) return fail(name, "Couldn't work out the date range.");
      const { data, error } = await supabase
        .from("events")
        .select("title, location, starts_at, all_day")
        .gte("starts_at", from)
        .lt("starts_at", to)
        .order("starts_at", { ascending: true })
        .limit(40);
      if (error) return fail(name, "Couldn't load events.");
      return {
        result: (data ?? []).map((e) => ({
          title: e.title,
          location: e.location,
          when: describeInstant(e.starts_at as string, tz, e.all_day as boolean),
        })),
      };
    }

    case "create_goal": {
      const title = str(args.title, 200);
      if (!title) return fail(name, "A goal needs a title (up to 200 characters).");
      let target: number | null = null;
      if (args.target !== undefined && args.target !== null) {
        if (typeof args.target !== "number" || !Number.isFinite(args.target) || args.target <= 0) {
          return fail(name, "The target must be a number above zero.");
        }
        target = args.target;
      }
      const unit = str(args.unit, 30);
      const { error } = await supabase.from("goals").insert({ title, target_value: target, unit });
      if (error) return fail(name, "The goal could not be saved.");
      return { result: { ok: true, title, target, unit }, action: { tool: name, ok: true, summary: `Goal added: ${title}` } };
    }

    default:
      return fail(name, `Unknown tool: ${name}`);
  }
}
