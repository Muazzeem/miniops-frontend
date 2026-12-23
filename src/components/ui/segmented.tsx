import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: number;
};

/** A row of choices where one is on: views, periods and quick filters. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  iconOnly = false,
  className,
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Show only the icons; labels stay available to screen readers and as tooltips. */
  iconOnly?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex w-fit max-w-full overflow-x-auto rounded-full bg-card p-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          {...(iconOnly && { "aria-label": o.label, title: o.label })}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-control shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-colors [&_svg]:size-4",
            iconOnly ? "w-control" : "px-4",
            o.value === value
              ? "bg-foreground text-background"
              : "text-secondary-foreground hover:bg-secondary",
          )}
        >
          {o.icon}
          {!iconOnly && o.label}
          {o.count !== undefined && <span className="opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
