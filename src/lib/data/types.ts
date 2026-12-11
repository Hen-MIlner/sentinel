export type Priority = "low" | "medium" | "high";

export type Task = {
  id: string;
  title: string;
  priority: Priority;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
};

export type Goal = {
  id: string;
  title: string;
  target_value: number | null;
  current_value: number;
  unit: string | null;
  deadline: string | null;
  status: "active" | "done" | "dropped";
  created_at: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  created_at: string;
};
