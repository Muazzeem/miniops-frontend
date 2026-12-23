import type { TaskStatus } from "./api";

/** Board columns are tinted by how far along the work is. */
export const STATUS_COLUMN: Record<TaskStatus, string> = {
  "To Do": "bg-tile-idle",
  "In Progress": "bg-tile-plan",
  "In Review": "bg-tile-done",
  Feedback: "bg-tile-wait",
  Done: "bg-tile-good",
};
