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
      activeProps={{
        className: "bg-sidebar-accent text-sidebar-accent-foreground [&>svg]:text-primary",
      }}
      inactiveProps={{
        className: "text-sidebar-foreground hover:bg-surface-subtle hover:text-foreground",
      }}
      className={cn(
        "relative flex h-11 items-center gap-3 rounded-2xl text-base font-semibold transition-colors",
        compact ? "mx-auto w-11 justify-center" : "px-3.5",
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={2.2} />
      {!compact && <span className="truncate">{label}</span>}
      {badge > 0 &&
        (compact ? (
          <span className="absolute right-1.5 top-1 size-2 rounded-full bg-primary ring-2 ring-sidebar" />
        ) : (
          <span className="ml-auto min-w-5 rounded-full bg-primary px-1.5 text-center text-xs font-bold leading-5 text-primary-foreground">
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
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none]">
          {groups
            .filter((group) => group.items.length)
            .map((group, i) => (
              <div key={group.label ?? i} role="group" aria-label={group.label}>
                {group.label &&
                  (compact ? (
                    <span className="mx-3 my-2 block h-px bg-border" />
                  ) : (
                    <p className="px-3.5 pb-1 pt-4 text-xs font-medium text-sidebar-foreground/75">
                      {group.label}
                    </p>
                  ))}
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavItem key={item.to} item={item} compact={compact} onNavigate={onNavigate} />
                  ))}
                </div>
              </div>
            ))}
        </div>
        <div className="pt-2">
          <NavItem item={footer} compact={compact} onNavigate={onNavigate} />
        </div>
      </nav>
    </TooltipProvider>
  );
}
