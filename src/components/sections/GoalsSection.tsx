"use client";

import { useState } from "react";
import { Check, Minus, Plus, Trash2 } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { goalPercent, useGoals } from "@/lib/data/goals";
import type { Goal } from "@/lib/data/types";

const field = "no-swipe h-12 rounded-panel border border-line bg-ink px-3 text-[16px] text-fg placeholder:text-faint";

function GoalCard({
  goal,
  onValue,
  onStatus,
  onDelete,
}: {
  goal: Goal;
  onValue: (n: number) => void;
  onStatus: (s: Goal["status"]) => void;
  onDelete: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const pct = goalPercent(goal);
  const done = goal.status === "done";
  const unit = goal.unit ? ` ${goal.unit}` : "";

  return (
    <li className="py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-[17px] ${done ? "text-muted line-through" : "text-fg"}`}>{goal.title}</p>
          {goal.target_value ? (
            <p className="mt-0.5 text-sm text-muted">
              {goal.current_value}
              {unit} of {goal.target_value}
              {unit} · {pct}%
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-muted">{done ? "Complete" : "In progress"}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onStatus(done ? "active" : "done")}
            aria-label={done ? "Reopen goal" : "Mark goal complete"}
            className={`flex h-11 w-11 items-center justify-center rounded-panel border ${
              done ? "border-cyan bg-cyan text-ink" : "border-line text-muted active:border-cyan"
            }`}
          >
            <Check size={19} strokeWidth={2.25} />
          </button>
          {confirm ? (
            <>
              <button type="button" onClick={onDelete} className="h-11 rounded-panel bg-bad px-3 text-[15px] font-medium text-ink">
                Delete
              </button>
              <button type="button" onClick={() => setConfirm(false)} className="h-11 rounded-panel border border-line px-3 text-[15px] text-fg">
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              aria-label={`Delete goal "${goal.title}"`}
              className="flex h-11 w-11 items-center justify-center rounded-panel text-faint active:bg-raised active:text-bad"
            >
              <Trash2 size={19} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {goal.target_value ? (
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct ?? 0} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-cyan transition-[width] duration-300" style={{ width: `${pct ?? 0}%` }} />
          </div>
          <button
            type="button"
            onClick={() => onValue(Math.max(0, goal.current_value - 1))}
            aria-label="Decrease progress by 1"
            className="flex h-11 w-11 items-center justify-center rounded-panel border border-line text-fg active:bg-raised"
          >
            <Minus size={18} />
          </button>
          <button
            type="button"
            onClick={() => onValue(goal.current_value + 1)}
            aria-label="Increase progress by 1"
            className="flex h-11 w-11 items-center justify-center rounded-panel border border-line text-fg active:bg-raised"
          >
            <Plus size={18} />
          </button>
        </div>
      ) : null}
    </li>
  );
}

export function GoalsSection() {
  const { goals, loading, error, add, patch, remove } = useGoals();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [busy, setBusy] = useState(false);

  const active = goals.filter((g) => g.status === "active");
  const finished = goals.filter((g) => g.status === "done");

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || busy) return;
    const n = target.trim() === "" ? null : Number(target);
    if (n !== null && (!Number.isFinite(n) || n <= 0)) return;
    setBusy(true);
    const ok = await add({ title: trimmed, target: n, unit });
    setBusy(false);
    if (ok) {
      setTitle("");
      setTarget("");
      setUnit("");
    }
  }

  const renderGoal = (g: Goal) => (
    <GoalCard
      key={g.id}
      goal={g}
      onValue={(n) => void patch(g.id, { current_value: n })}
      onStatus={(s) => void patch(g.id, { status: s })}
      onDelete={() => void remove(g.id)}
    />
  );

  return (
    <div className="mx-auto grid max-w-3xl gap-4 p-4 pb-8">
      <Panel title="Add a goal" aside={`${active.length} active`}>
        <form onSubmit={submit} className="grid gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="What do you want to achieve?"
            aria-label="Goal title"
            className={`${field} w-full`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Target (optional)"
              aria-label="Target number"
              className={`${field} w-44`}
            />
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              maxLength={30}
              placeholder="Unit, e.g. sales"
              aria-label="Unit"
              className={`${field} w-40`}
            />
            <button
              type="submit"
              disabled={!title.trim() || busy}
              className="ml-auto h-12 rounded-panel bg-cyan px-6 text-[16px] font-semibold text-ink disabled:opacity-40 active:opacity-80"
            >
              Add goal
            </button>
          </div>
        </form>
      </Panel>

      {error ? (
        <p role="alert" className="rounded-panel border border-bad/40 bg-panel px-4 py-3 text-sm text-bad">
          {error}
        </p>
      ) : null}

      <Panel title="Active goals">
        {loading ? (
          <p className="py-2 text-sm text-muted">Loading…</p>
        ) : active.length === 0 ? (
          <p className="py-2 text-[15px] text-muted">No active goals. Add one above.</p>
        ) : (
          <ul className="divide-y divide-line">{active.map(renderGoal)}</ul>
        )}
      </Panel>

      {finished.length > 0 ? (
        <Panel title="Completed">
          <ul className="divide-y divide-line">{finished.map(renderGoal)}</ul>
        </Panel>
      ) : null}
    </div>
  );
}
