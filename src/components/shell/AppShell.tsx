"use client";

import { useCallback, useEffect, useState } from "react";
import { SECTIONS } from "@/lib/sections";
import { Dashboard } from "@/components/sections/Dashboard";
import { AlarmSection } from "@/components/sections/AlarmSection";
import { CalendarSection } from "@/components/sections/CalendarSection";
import { TasksSection } from "@/components/sections/TasksSection";
import { GoalsSection } from "@/components/sections/GoalsSection";
import { SettingsSection } from "@/components/sections/SettingsSection";
import { TrainingSection } from "@/components/sections/TrainingSection";
import { AssistantLauncher } from "@/components/assistant/AssistantLauncher";
import { AlarmRinger } from "./AlarmRinger";
import { BottomNav } from "./BottomNav";
import { ModeProvider, useMode } from "./ModeProvider";
import { Pager } from "./Pager";
import { SleepScreen } from "./SleepScreen";
import { TopBar } from "./TopBar";

function indexFromHash(): number {
  const id = window.location.hash.replace("#", "");
  const i = SECTIONS.findIndex((s) => s.id === id);
  return i === -1 ? 0 : i;
}

function Shell() {
  const { mode } = useMode();
  const [index, setIndex] = useState(0);

  // Deep links: /#tasks opens the Tasks section. Only plain #name hashes are used.
  useEffect(() => {
    setIndex(indexFromHash());
    const onHash = () => setIndex(indexFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((i: number) => {
    setIndex(i);
    const id = SECTIONS[i]?.id;
    if (id) window.history.replaceState(null, "", `#${id}`);
  }, []);

  if (mode === "sleep") {
    return (
      <>
        <SleepScreen />
        <AlarmRinger />
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <TopBar index={index} />
      <main className="min-h-0 flex-1">
        <Pager index={index} onIndexChange={go}>
          {[
            <Dashboard key="dashboard" />,
            <TasksSection key="tasks" />,
            <GoalsSection key="goals" />,
            <CalendarSection key="calendar" />,
            <AlarmSection key="alarms" />,
            <TrainingSection key="training" />,
            <SettingsSection key="settings" />,
          ]}
        </Pager>
      </main>
      <BottomNav index={index} onSelect={go} />
      <AssistantLauncher />
      <AlarmRinger />
    </div>
  );
}

export function AppShell() {
  return (
    <ModeProvider>
      <Shell />
    </ModeProvider>
  );
}
