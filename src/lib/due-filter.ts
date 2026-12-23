import type { TaskItem } from "@/features/store";

/** Quick filters by due date. They look at open tasks only; "all" keeps everything. */
export type DueFilter = "all" | "overdue" | "today" | "week" | "none";

export const DUE_LABELS: Record<DueFilter, string> = {
  all: "All",
  overdue: "Overdue",
  today: "Today",
  week: "Next 7 days",
  none: "No date",
};

/** The last day of "Next 7 days", which starts today. Dates are "YYYY-MM-DD". */
export function sevenDaysFrom(today: string) {
  const end = new Date(`${today}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  return end.toISOString().slice(0, 10);
}

export function matchesDue(
  task: Pick<TaskItem, "status" | "dueDate" | "isOverdue">,
  filter: DueFilter,
  today: string,
) {
  if (filter === "all") return true;
  if (task.status === "Done") return false;
  if (filter === "overdue") return task.isOverdue;
  if (filter === "none") return !task.dueDate;
  if (!task.dueDate) return false;
  return filter === "today"
    ? task.dueDate === today
    : task.dueDate >= today && task.dueDate <= sevenDaysFrom(today);
}
