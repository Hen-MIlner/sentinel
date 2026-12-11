"use client";

import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { dueLabel, useTasks } from "@/lib/data/tasks";
import type { Priority } from "@/lib/data/types";

type Filter = "open" | "done" | "all";
const PRIORITIES: Priority[] = ["low", "medium", "high"];
const FILTERS: { id: Filter; label: string }[] = [
  { id: "open", label: "Open" },
  { id: "done", label: "Done" },
  { id: "all", label: "All" },
];

const field = "no-swipe h-12 rounded-panel border border-line bg-ink px-3 text-[16px] text-fg placeholder:text-faint";

export function TasksSection() {
  const { tasks, loading, error, add, toggle, remove } = useTasks();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState<Filter>("open");
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const open = tasks.filter((t) => !t.completed_at).length;
  const done = tasks.length - open;
  const shown = tasks.filter((t) => (filter === "all" ? true : filter === "open" ? !t.completed_at : !!t.completed_at));

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    const ok = await add({ title: trimmed, priority, due });
    setBusy(false);
    if (ok) {
      setTitle("");
      setDue("");
    }
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4 pb-8">
      <Panel title="Add a task" aside={`${open} open · ${done} done`}>
        <form onSubmit={submit} className="grid gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={300}
            placeholder="What needs doing?"
            aria-label="Task title"
            className={`${field} w-full`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <div role="radiogroup" aria-label="Priority" className="flex overflow-hidden rounded-panel border border-line">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={priority === p}
                  onClick={() => setPriority(p)}
                  className={`h-12 px-4 text-[15px] capitalize ${priority === p ? "bg-raised text-cyan" : "text-muted active:bg-raised"}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className={field} />
            <button
              type="submit"
              disabled={!title.trim() || busy}
              className="ml-auto h-12 rounded-panel bg-cyan px-6 text-[16px] font-semibold text-ink disabled:opacity-40 active:opacity-80"
            >
              Add task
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
        title="Tasks"
        aside={
          <div role="tablist" className="flex gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-9 rounded-panel px-3 text-sm ${filter === f.id ? "bg-raised text-cyan" : "text-muted"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      >
        {loading ? (
          <p className="py-2 text-sm text-muted">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="py-2 text-[15px] text-muted">
            {filter === "done" ? "Nothing finished yet." : filter === "open" ? "No open tasks. Add one above." : "No tasks yet."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((t) => {
              const finished = !!t.completed_at;
              const due = dueLabel(t.due_at, finished);
              return (
                <li key={t.id} className="flex min-h-[68px] items-center gap-3 py-2">
                  <button
                    type="button"
                    onClick={() => void toggle(t)}
                    aria-label={finished ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                      finished ? "border-cyan bg-cyan text-ink" : "border-faint text-transparent active:border-cyan"
                    }`}
                  >
                    <Check size={18} strokeWidth={2.5} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[16px] ${finished ? "text-muted line-through" : "text-fg"}`}>{t.title}</p>
                    <p className="mt-0.5 flex items-center gap-3 text-sm text-muted">
                      <span
                        className={t.priority === "high" ? "text-warn" : t.priority === "low" ? "text-faint" : ""}
                      >
                        {t.priority}
                      </span>
                      {due ? <span className={due.overdue ? "text-bad" : ""}>{due.text}</span> : null}
                    </p>
                  </div>
                  {confirmId === t.id ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(null);
                          void remove(t.id);
                        }}
                        className="h-11 rounded-panel bg-bad px-4 text-[15px] font-medium text-ink"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="h-11 rounded-panel border border-line px-4 text-[15px] text-fg"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(t.id)}
                      aria-label={`Delete "${t.title}"`}
                      className="flex h-11 w-11 items-center justify-center rounded-panel text-faint active:bg-raised active:text-bad"
                    >
                      <Trash2 size={19} strokeWidth={1.75} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
