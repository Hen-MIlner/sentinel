"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, SendHorizontal, Volume2, VolumeX, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Role = "user" | "assistant";
type Action = { tool: string; ok: boolean; summary: string };
type Msg = { id: string; role: Role; content: string; at: string; actions?: Action[] };

const CONVERSATION_KEY = "sentinel.conversation.v1";

function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
}

export function ChatSheet({ open, onClose, initialPrompt = "" }: { open: boolean; onClose: () => void; initialPrompt?: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const stopSpeech = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setSpeakingId(null);
  }, []);

  const speak = useCallback(async (message: Msg) => {
    if (speakingId === message.id) {
      stopSpeech();
      return;
    }
    stopSpeech();
    setError(null);
    setSpeakingId(message.id);
    try {
      const response = await fetch("/api/ai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.content }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Fish Audio couldn't generate speech.");
      }
      const url = URL.createObjectURL(await response.blob());
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = stopSpeech;
      audio.onerror = () => {
        stopSpeech();
        setError("Audio playback failed. Try again.");
      };
      await audio.play();
    } catch (err) {
      stopSpeech();
      setError(err instanceof Error ? err.message : "Couldn't play the voice reply.");
    }
  }, [speakingId, stopSpeech]);

  useEffect(() => () => {
    audioRef.current?.pause();
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
  }, []);

  useEffect(() => {
    if (open && initialPrompt) setDraft(initialPrompt);
  }, [open, initialPrompt]);

  // Reopen the last conversation from the account.
  useEffect(() => {
    if (!open || loaded) return;
    setLoaded(true);
    let id: string | null = null;
    try {
      id = window.localStorage.getItem(CONVERSATION_KEY);
    } catch {
      /* ignore */
    }
    if (!id) return;
    setConversationId(id);
    void (async () => {
      const { data } = await createClient()
        .from("messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true })
        .limit(100);
      if (data) {
        setMessages(
          data
            .filter((m) => m.role === "user" || m.role === "assistant")
            .map((m) => ({ id: m.id as string, role: m.role as Role, content: m.content as string, at: m.created_at as string })),
        );
      }
    })();
  }, [open, loaded]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    setDraft("");
    const mine: Msg = { id: `local-${Date.now()}`, role: "user", content: text, at: new Date().toISOString() };
    setMessages((m) => [...m, mine]);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        reply?: string;
        conversationId?: string;
        actions?: Action[];
      };
      if (!res.ok || !data.reply) {
        setError(data.error ?? "Something went wrong. Try again.");
        setDraft(text);
        setMessages((m) => m.filter((x) => x.id !== mine.id));
      } else {
        if (data.conversationId) {
          setConversationId(data.conversationId);
          try {
            window.localStorage.setItem(CONVERSATION_KEY, data.conversationId);
          } catch {
            /* ignore */
          }
        }
        for (const action of data.actions ?? []) {
          if (action.ok && action.tool === "set_mode") {
            const mode = action.summary.match(/^Switched to (Day|Focus|Night|Sleep|Custom) mode$/i)?.[1]?.toLowerCase();
            if (mode) window.dispatchEvent(new CustomEvent("sentinel:mode", { detail: { mode } }));
          }
        }
        setMessages((m) => [
          ...m,
          { id: `a-${Date.now()}`, role: "assistant", content: data.reply!, at: new Date().toISOString(), actions: data.actions },
        ]);
      }
    } catch {
      setError("Couldn't reach SENTINEL. Check your connection.");
      setDraft(text);
      setMessages((m) => m.filter((x) => x.id !== mine.id));
    }
    setBusy(false);
  }, [draft, busy, conversationId]);

  const newChat = () => {
    setMessages([]);
    setConversationId(null);
    setError(null);
    try {
      window.localStorage.removeItem(CONVERSATION_KEY);
    } catch {
      /* ignore */
    }
    inputRef.current?.focus();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Assistant">
      <button type="button" aria-label="Close assistant" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <section className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-panel pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
          <h2 className="text-[16px] font-medium text-fg">Assistant</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={newChat}
              className="flex h-11 items-center gap-1.5 rounded-panel px-3 text-sm text-muted active:bg-raised"
            >
              <Plus size={16} /> New chat
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-11 w-11 items-center justify-center rounded-panel text-muted active:bg-raised"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="pt-6 text-[15px] leading-relaxed text-muted">
              <p className="text-fg">Ask me to add things, or ask what's coming up.</p>
              <ul className="mt-3 grid gap-1.5">
                <li>"Dentist on Friday at 3pm"</li>
                <li>"Add a task: buy milk, due tomorrow"</li>
                <li>"What's on this week?"</li>
              </ul>
            </div>
          ) : (
            <ul className="grid gap-4">
              {messages.map((m) => (
                <li key={m.id} className={m.role === "user" ? "flex flex-col items-end" : "flex flex-col items-start"}>
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-panel px-4 py-3 text-[15px] leading-relaxed ${
                      m.role === "user" ? "bg-cyan text-ink" : "border border-line bg-raised text-fg"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === "assistant" ? (
                    <button
                      type="button"
                      onClick={() => void speak(m)}
                      aria-label={speakingId === m.id ? "Stop speaking" : "Listen to reply"}
                      className="mt-1 flex h-8 items-center gap-1.5 rounded-panel px-2 text-xs text-muted active:bg-raised"
                    >
                      {speakingId === m.id ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      {speakingId === m.id ? "Stop" : "Listen"}
                    </button>
                  ) : null}
                  {m.actions && m.actions.length > 0 ? (
                    <ul className="mt-2 grid max-w-[88%] gap-1">
                      {m.actions.map((a, i) => (
                        <li key={i} className={`text-xs ${a.ok ? "text-ok" : "text-bad"}`}>
                          {a.ok ? "Saved" : "Failed"}: {a.summary}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <span className="mt-1 text-[11px] text-faint">{timeOf(m.at)}</span>
                </li>
              ))}
              {busy ? (
                <li className="flex items-start">
                  <div className="rounded-panel border border-line bg-raised px-4 py-3 text-[15px] text-muted" role="status">
                    Thinking…
                  </div>
                </li>
              ) : null}
            </ul>
          )}
          <div ref={endRef} />
        </div>

        {error ? (
          <p role="alert" className="mx-4 mb-2 rounded-panel border border-bad/40 px-3 py-2 text-sm text-bad">
            {error}
          </p>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="flex shrink-0 items-end gap-2 border-t border-line p-3"
        >
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder="Message SENTINEL"
            aria-label="Message"
            className="no-swipe max-h-32 min-h-12 flex-1 resize-none rounded-panel border border-line bg-ink px-3 py-3 text-[16px] text-fg placeholder:text-faint"
          />
          <button
            type="submit"
            disabled={!draft.trim() || busy}
            aria-label="Send"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-panel bg-cyan text-ink disabled:opacity-40 active:opacity-80"
          >
            <SendHorizontal size={20} />
          </button>
        </form>
      </section>
    </div>
  );
}
