import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

export type NavEntry = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Highlight only on this exact path, not on pages below it. */
  exact?: boolean;
  /** Unread count. */
  badge?: number;
};
export type NavGroup = { label?: string; items: NavEntry[] };

function NavItem({
  item: { to, label, icon: Icon, exact = false, badge = 0 },
  compact,
  onNavigate,
}: {
  item: NavEntry;
  compact: boolean;
  onNavigate?: (() => void) | undefined;
}) {
  const link = (
    <Link
      to={to}
      activeOptions={{ exact }}
      onClick={onNavigate}
      aria-label={badge ? `${label}, ${badge} unread` : label}
      activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
      inactiveProps={{
        className: "text-secondary-foreground hover:bg-secondary hover:text-foreground",
      }}
      className={cn(
        "relative flex h-control items-center gap-2.5 rounded-md text-sm font-medium transition-colors",
        compact ? "mx-auto w-10 justify-center" : "px-2",
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.8} />
      {!compact && <span className="truncate">{label}</span>}
      {badge > 0 &&
        (compact ? (
          <span className="absolute right-1.5 top-1 size-2 rounded-full bg-primary ring-2 ring-sidebar" />
        ) : (
          <span className="ml-auto min-w-5 rounded-full bg-primary px-1.5 text-center text-xs font-medium leading-5 text-primary-foreground">
            {badge > 99 ? "99+" : badge}
          </span>
        ))}
    </Link>
  );
  if (!compact) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/** The sidebar menu: grouped links, with `footer` pinned to the bottom. */
export function AppNav({
  groups,
  footer,
  compact = false,
  onNavigate,
}: {
  groups: NavGroup[];
  footer: NavEntry;
  compact?: boolean;
  onNavigate?: (() => void) | undefined;
}) {
  return (
    <TooltipProvider delayDuration={150}>
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          {groups
            .filter((group) => group.items.length)
            .map((group, i) => (
              <div key={group.label ?? i} role="group" aria-label={group.label}>
                {group.label &&
                  (compact ? (
                    <span className="mx-2 my-2 block h-px bg-border" />
                  ) : (
                    <p className="px-2 pb-1 pt-3 text-xs font-medium text-muted-foreground">
                      {group.label}
                    </p>
                  ))}
                <div className="space-y-px">
                  {group.items.map((item) => (
                    <NavItem key={item.to} item={item} compact={compact} onNavigate={onNavigate} />
                  ))}
                </div>
              </div>
            ))}
        </div>
        <div className="border-t pt-2">
          <NavItem item={footer} compact={compact} onNavigate={onNavigate} />
        </div>
      </nav>
    </TooltipProvider>
  );
}
