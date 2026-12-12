"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { supabaseConfigured } from "@/lib/supabase/config";
import { ChatSheet } from "./ChatSheet";

/** Floating button that opens the assistant. Hidden when sign-in isn't configured. */
export function AssistantLauncher() {
  const [open, setOpen] = useState(false);
  if (!supabaseConfigured) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open assistant"
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+88px)] right-4 z-40 flex h-14 items-center gap-2 rounded-full border border-cyan/40 bg-panel px-5 text-[15px] font-medium text-cyan shadow-lg shadow-black/40 active:bg-raised"
      >
        <MessageSquare size={20} />
        Ask
      </button>
      <ChatSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
