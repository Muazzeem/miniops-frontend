import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  success: "bg-positive-soft text-positive",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-destructive",
  info: "bg-info-soft text-info",
  neutral: "bg-secondary text-secondary-foreground",
} as const;
type Tone = keyof typeof TONES;

const LABEL_TONES: Record<Exclude<Tone, "neutral">, string[]> = {
  success: ["Healthy", "Active", "Done", "Completed", "Approved", "Responded"],
  warning: ["Attention", "In Progress", "Pending", "Invited", "Waiting", "New", "On Hold", "High"],
  danger: ["At Risk", "Loss", "Overdue", "Urgent", "Suspended", "Rejected"],
  info: ["In Review", "Feedback"],
};
const toneOf = (label: string): Tone =>
  (Object.keys(LABEL_TONES) as (keyof typeof LABEL_TONES)[]).find((tone) =>
    LABEL_TONES[tone].includes(label),
  ) ?? "neutral";

/** A status, priority, role or health label. The same word has the same color everywhere. */
export function StatusPill({
  label,
  children = label,
  className,
}: {
  /** The word that picks the color; only needed when `children` holds more than that word. */
  label?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium",
        TONES[toneOf(label ?? String(children))],
        className,
      )}
    >
      {children}
    </span>
  );
}
