import { cn } from "@/lib/utils";

/** App icon, with the product name unless `compact`. Takes the text color around it. */
export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img
        src="/apple-touch-icon.png"
        alt={compact ? "MiniOps" : ""}
        className="size-9 shrink-0 rounded-xl"
      />
      {!compact && <span className="text-2xl font-extrabold tracking-tight">MiniOps</span>}
    </span>
  );
}
