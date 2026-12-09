import { AlarmClock, CalendarDays, LayoutDashboard, ListChecks, Settings, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type SectionId = "dashboard" | "tasks" | "goals" | "calendar" | "alarms" | "settings";

export const SECTIONS: { id: SectionId; label: string; Icon: LucideIcon }[] = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { id: "tasks", label: "Tasks", Icon: ListChecks },
  { id: "goals", label: "Goals", Icon: Target },
  { id: "calendar", label: "Calendar", Icon: CalendarDays },
  { id: "alarms", label: "Alarms", Icon: AlarmClock },
  { id: "settings", label: "Settings", Icon: Settings },
];
