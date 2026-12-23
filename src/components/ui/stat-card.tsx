import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatTone = "plain" | "late";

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
  /** "late" turns the figure red: something is overdue, over budget or losing money. */
  tone?: StatTone;
  onClick?: (() => void) | undefined;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      {...(onClick && { type: "button" as const, onClick })}
      className={cn(
        "@container flex min-w-0 flex-col rounded-3xl bg-card p-5 text-left",
        onClick &&
          "cursor-pointer transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none",
      )}
    >
      <span className="block text-sm font-semibold text-muted-foreground">{label}</span>
      {/* Scales with the tile, so long amounts such as "BDT 2,500,000" still fit. */}
      <strong
        className={cn(
          "mt-auto block truncate pt-4 text-[clamp(1.375rem,14cqw,2.5rem)] font-extrabold leading-tight tracking-tight tabular-nums",
          tone === "late" && "text-destructive",
        )}
      >
        {value}
      </strong>
      {hint && <span className="block truncate text-sm text-muted-foreground">{hint}</span>}
    </Comp>
  );
}
