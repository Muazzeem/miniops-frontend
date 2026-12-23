import type { ReactNode } from "react";
import { Check, Pause, X } from "lucide-react";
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
export const statusTone = (label: string) => TONES[toneOf(label)];

/** How far along each status is, drawn as a filling circle. */
const STEPS: Record<string, number> = {
  "To Do": 0,
  Planning: 0,
  "In Progress": 0.35,
  Active: 0.5,
  "In Review": 0.65,
  Feedback: 0.85,
  Done: 1,
  Completed: 1,
};
/** Signal bars, from one for Low to four for Urgent. */
const BARS: Record<string, number> = { Low: 1, Medium: 2, High: 3, Urgent: 4 };

/** The small picture that goes with a task status, project status or priority. */
export function StatusGlyph({ label }: { label: string }) {
  const bars = BARS[label];
  if (bars)
    return (
      <svg viewBox="0 0 14 14" aria-hidden="true" className="size-3.5 shrink-0 fill-current">
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={i * 3.6}
            y={9.5 - i * 2.8}
            width="2.6"
            height={4 + i * 2.8}
            rx="1.2"
            opacity={i < bars ? 1 : 0.25}
          />
        ))}
      </svg>
    );
  if (label === "On Hold") return <Pause aria-hidden="true" className="size-3.5" strokeWidth={3} />;
  if (label === "Cancelled") return <X aria-hidden="true" className="size-3.5" strokeWidth={3} />;
  const step = STEPS[label];
  if (step === undefined) return null;
  if (step === 1)
    return (
      <span className="grid size-3.5 shrink-0 place-items-center rounded-full bg-current">
        <Check aria-hidden="true" className="size-2.5 text-white" strokeWidth={4} />
      </span>
    );
  return (
    <svg viewBox="0 0 14 14" aria-hidden="true" className="size-3.5 shrink-0 -rotate-90">
      <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle
        cx="7"
        cy="7"
        r="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        pathLength="1"
        strokeDasharray={`${step} 1`}
      />
    </svg>
  );
}

/** A status, priority, role or health label. The same word has the same color everywhere. */
export function StatusPill({ children, className }: { children: ReactNode; className?: string }) {
  const label = String(children);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-4",
        statusTone(label),
        className,
      )}
    >
      <StatusGlyph label={label} />
      {children}
    </span>
  );
}
