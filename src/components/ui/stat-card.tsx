import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One headline figure: label, value and an optional line of context. Clickable with `onClick`. */
export function StatCard({
  label,
  value,
  hint,
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  onClick?: (() => void) | undefined;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      {...(onClick && { type: "button" as const, onClick })}
      className={cn(
        "block min-w-0 rounded-2xl border bg-card px-4 py-3.5 text-left",
        onClick && "transition-colors hover:border-border-strong",
      )}
    >
      <span className="block text-sm font-medium text-muted-foreground max-sm:line-clamp-2 sm:truncate">
        {label}
      </span>
      <strong className="mt-0.5 block truncate text-xl font-semibold tracking-tight tabular-nums sm:text-stat">
        {value}
      </strong>
      {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
    </Comp>
  );
}
