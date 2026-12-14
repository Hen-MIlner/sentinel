"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Activity, CalendarDays, Check, Clock3, MessageSquare, Plus, Trash2 } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";
import { useLiveRows } from "@/lib/data/useLiveRows";

type TrainingType = "running" | "soccer" | "cricket" | "futsal" | "recovery" | "other";
type TrainingStatus = "planned" | "completed" | "skipped";
type TrainingSession = {
  id: string;
  title: string;
  session_date: string;
  session_type: TrainingType;
  notes: string | null;
  status: TrainingStatus;
  created_at: string;
};

const COLUMNS = "id, title, session_date, session_type, notes, status, created_at";
const TYPES: { value: TrainingType; label: string }[] = [
  { value: "running", label: "Running" },
  { value: "soccer", label: "Soccer" },
  { value: "cricket", label: "Cricket" },
  { value: "futsal", label: "Futsal" },
  { value: "recovery", label: "Recovery" },
  { value: "other", label: "Other" },
];

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dateLabel(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-AU", {
    weekday: "short", day: "numeric", month: "short",
  });
}

export function TrainingSection() {
  const { rows, setRows, loading, error, setError, reload } = useLiveRows<TrainingSession>("training_sessions", COLUMNS);
  const [title, setTitle] = useState("Pre-season conditioning");
  const [date, setDate] = useState(todayLocal);
  const [type, setType] = useState<TrainingType>("running");
  const [notes, setNotes] = useState("10 rounds: 1 minute hard running, 30 seconds easy jogging, then a short sprint block and cool-down.");
  const [saving, setSaving] = useState(false);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.session_date.localeCompare(b.session_date) || b.created_at.localeCompare(a.created_at)),
    [rows],
  );
  const today = sorted.filter((s) => s.session_date === todayLocal());
  const upcoming = sorted.filter((s) => s.session_date >= todayLocal() && s.status === "planned");
  const history = [...sorted].filter((s) => s.status !== "planned").reverse().slice(0, 12);

  async function addSession(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim() || !date || !supabaseConfigured || saving) return;
    setSaving(true);
    setError(null);
    const { data, error: insertError } = await createClient()
      .from("training_sessions")
      .insert({ title: title.trim(), session_date: date, session_type: type, notes: notes.trim() || null, status: "planned" })
      .select(COLUMNS)
      .single();
    if (insertError || !data) {
      setError("Couldn't save this session. Check that the SENTINEL training table has been set up in Supabase.");
    } else {
      setRows((current) => [data as TrainingSession, ...current]);
      setTitle("");
      setNotes("");
    }
    setSaving(false);
  }

  async function updateStatus(session: TrainingSession, status: TrainingStatus) {
    const { error: updateError } = await createClient()
      .from("training_sessions")
      .update({ status })
      .eq("id", session.id);
    if (updateError) setError("Couldn't update that session.");
    else setRows((current) => current.map((s) => s.id === session.id ? { ...s, status } : s));
  }

  async function removeSession(session: TrainingSession) {
    const { error: deleteError } = await createClient().from("training_sessions").delete().eq("id", session.id);
    if (deleteError) setError("Couldn't delete that session.");
    else setRows((current) => current.filter((s) => s.id !== session.id));
  }

  function askSentinel(session?: TrainingSession) {
    const prompt = session
      ? `I'm planning this training session for ${session.session_date}: ${session.title}. Type: ${session.session_type}. Details: ${session.notes || "No extra details"}. Check it against my recent training and calendar, and tell me whether the workload and recovery look sensible.`
      : "Review my planned training for today against my recent sessions and calendar. Tell me whether the workload and recovery look sensible.";
    window.dispatchEvent(new CustomEvent("sentinel:ask", { detail: { prompt } }));
  }

  const inputClass = "h-12 w-full rounded-xl border border-line bg-ink px-3 text-[15px] text-fg outline-none focus:border-cyan";
  const labelClass = "mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted";

  if (!supabaseConfigured) {
    return <div className="mx-auto max-w-3xl p-4"><Panel title="Training"><p className="text-sm text-muted">Connect Supabase to save training sessions and sync them between your devices.</p></Panel></div>;
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-4 p-4 pb-10 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan">SENTINEL / PERFORMANCE</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Training</h1>
          <p className="mt-1 text-sm text-muted">Plan sessions, log what you complete and check your workload.</p>
        </div>
        <button type="button" onClick={() => askSentinel()} className="flex h-11 items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/10 px-3 text-sm font-medium text-cyan active:bg-cyan/20">
          <MessageSquare size={16} /> Ask SENTINEL
        </button>
      </div>

      <Panel title="Add a training session" aside={<Activity size={16} className="text-cyan" />}>
        <form onSubmit={addSession} className="grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className={labelClass}>Session name</span>
            <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required placeholder="e.g. Pre-season intervals" />
          </label>
          <label><span className={labelClass}>Date</span>
            <input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label><span className={labelClass}>Type</span>
            <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as TrainingType)}>
              {TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="sm:col-span-2"><span className={labelClass}>Plan / notes</span>
            <textarea className="min-h-24 w-full resize-y rounded-xl border border-line bg-ink px-3 py-3 text-[15px] text-fg outline-none focus:border-cyan" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1200} placeholder="Add intervals, drills, duration or how you felt..." />
          </label>
          <button type="submit" disabled={saving || !title.trim()} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-cyan px-4 font-semibold text-ink disabled:opacity-50 sm:col-span-2">
            <Plus size={17} /> {saving ? "Saving..." : "Add to training plan"}
          </button>
        </form>
      </Panel>

      <Panel title="Today's sessions" aside={<CalendarDays size={15} className="text-muted" />}>
        {loading ? <p className="text-sm text-muted">Loading training...</p> : today.length ? (
          <div className="grid gap-3">{today.map((session) => <SessionCard key={session.id} session={session} onAsk={askSentinel} onStatus={updateStatus} onDelete={removeSession} />)}</div>
        ) : <p className="text-sm text-muted">Nothing planned for today. Add a session above when you need one.</p>}
      </Panel>

      <Panel title="Upcoming plan" aside={<Clock3 size={15} className="text-muted" />}>
        {upcoming.length ? <div className="grid gap-3">{upcoming.map((session) => <SessionCard key={session.id} session={session} onAsk={askSentinel} onStatus={updateStatus} onDelete={removeSession} />)}</div> : <p className="text-sm text-muted">No upcoming sessions planned.</p>}
      </Panel>

      <Panel title="Training history">
        {history.length ? <div className="grid gap-3">{history.map((session) => <SessionCard key={session.id} session={session} onAsk={askSentinel} onStatus={updateStatus} onDelete={removeSession} />)}</div> : <p className="text-sm text-muted">Completed or skipped sessions will appear here.</p>}
      </Panel>

      {error ? <p role="alert" className="rounded-xl border border-bad/40 bg-bad/5 p-3 text-sm text-bad">{error}</p> : null}
      <p className="text-xs leading-relaxed text-muted">Training records sync through your SENTINEL account, so the same plan is available on your phone and iPad. Install SENTINEL from your browser's menu using “Add to Home screen”.</p>
    </div>
  );
}

function SessionCard({
  session, onAsk, onStatus, onDelete,
}: {
  session: TrainingSession;
  onAsk: (session: TrainingSession) => void;
  onStatus: (session: TrainingSession, status: TrainingStatus) => void;
  onDelete: (session: TrainingSession) => void;
}) {
  const statusLabel = session.status === "planned" ? "Planned" : session.status === "completed" ? "Completed" : "Skipped";
  return (
    <article className="rounded-xl border border-line bg-ink/60 p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium text-fg">{session.title}</h3>
            <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wider ${session.status === "completed" ? "bg-ok/10 text-ok" : session.status === "skipped" ? "bg-raised text-muted" : "bg-cyan/10 text-cyan"}`}>{statusLabel}</span>
          </div>
          <p className="mt-1 text-xs text-muted">{dateLabel(session.session_date)} · {TYPES.find((t) => t.value === session.session_type)?.label ?? "Other"}</p>
          {session.notes ? <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{session.notes}</p> : null}
        </div>
        <button type="button" aria-label={`Delete ${session.title}`} onClick={() => onDelete(session)} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-bad"><Trash2 size={16} /></button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {session.status === "planned" ? (
          <>
            <button type="button" onClick={() => onStatus(session, "completed")} className="flex h-9 items-center gap-1.5 rounded-lg border border-ok/30 px-3 text-xs font-medium text-ok"><Check size={14} /> Mark complete</button>
            <button type="button" onClick={() => onStatus(session, "skipped")} className="h-9 rounded-lg border border-line px-3 text-xs text-muted">Mark skipped</button>
          </>
        ) : (
          <button type="button" onClick={() => onStatus(session, "planned")} className="h-9 rounded-lg border border-line px-3 text-xs text-muted">Move back to planned</button>
        )}
        <button type="button" onClick={() => onAsk(session)} className="h-9 rounded-lg border border-cyan/30 px-3 text-xs font-medium text-cyan">Review with AI</button>
      </div>
    </article>
  );
}
