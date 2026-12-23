import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  plain: "bg-card",
  /** The one saturated tile on a page: its headline figure. */
  lead: "bg-lead text-white",
  good: "bg-tile-good",
  late: "bg-tile-late",
  plan: "bg-tile-plan",
  idle: "bg-tile-idle",
  done: "bg-tile-done",
  wait: "bg-tile-wait",
} as const;
export type StatTone = keyof typeof TONES;

/** One headline figure: label, value and an optional line of context. Clickable with `onClick`. */
export function StatCard({
  label,
  value,
  hint,
  tone = "plain",
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: StatTone;
  onClick?: (() => void) | undefined;
}) {
  const Comp = onClick ? "button" : "div";
  const quiet =
    tone === "lead"
      ? "text-lead-muted"
      : tone === "plain"
        ? "text-muted-foreground"
        : "text-foreground/75";
  return (
    <Comp
      {...(onClick && { type: "button" as const, onClick })}
      className={cn(
        "@container flex min-w-0 flex-col rounded-3xl p-5 text-left",
        TONES[tone],
        onClick &&
          "cursor-pointer transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none",
      )}
    >
      <span className={cn("block text-sm font-semibold", tone !== "plain" ? "" : quiet)}>
        {label}
      </span>
      {/* Scales with the tile, so long amounts such as "BDT 2,500,000" still fit. */}
      <strong className="mt-auto block truncate pt-4 text-[clamp(1.375rem,14cqw,2.5rem)] font-extrabold leading-tight tracking-tight tabular-nums">
        {value}
      </strong>
      {hint && <span className={cn("block truncate text-sm", quiet)}>{hint}</span>}
    </Comp>
  );
}
