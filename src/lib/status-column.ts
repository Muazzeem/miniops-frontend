import type { TaskStatus } from "./api";

/** Board columns take a light wash of their status pill's colour. */
export const STATUS_COLUMN: Record<TaskStatus, string> = {
  "To Do": "bg-muted",
  "In Progress": "bg-primary-soft",
  "In Review": "bg-info-soft",
  Feedback: "bg-warning-soft",
  Done: "bg-positive-soft",
};
