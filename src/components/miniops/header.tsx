import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell,
  FolderKanban,
  CalendarClock,
  CheckSquare,
  Clock,
  LogOut,
  Receipt,
  Settings,
  UserRound,
  UserRoundSearch,
  Users,
  ArrowLeftRight,
  Check,
  Repeat,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMiniOps } from "@/features/store";
import { initials, type NotificationType } from "@/data/ops";
import { cn } from "@/lib/utils";

/** Circular avatar. Uses the signed-in user's uploaded photo when `id` matches the profile. */
export function UserAvatar({
  id,
  name,
  className,
  online,
}: {
  id?: string | undefined;
  name: string;
  className?: string;
  online?: boolean;
}) {
  const { profile } = useMiniOps();
  const src = id === profile.id ? profile.avatar : undefined;
  const label = id === profile.id ? profile.name : name;
  return (
    <span
      className={cn(
        "relative inline-grid size-8 shrink-0 place-items-center rounded-full bg-avatar text-xs font-semibold text-avatar-foreground",
        className,
      )}
    >
      {src ? (
        <img src={src} alt={label} className="size-full rounded-full object-cover" />
      ) : (
        initials(label)
      )}
      {online !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card",
            online ? "bg-positive" : "bg-muted-foreground/40",
          )}
        />
      )}
    </span>
  );
}

const typeStyle: Record<NotificationType, [typeof Bell, string]> = {
  task: [CheckSquare, "bg-secondary text-secondary-foreground"],
  deadline: [CalendarClock, "bg-secondary text-secondary-foreground"],
  time: [Clock, "bg-secondary text-secondary-foreground"],
  expense: [Receipt, "bg-secondary text-secondary-foreground"],
  project: [FolderKanban, "bg-secondary text-secondary-foreground"],
  team: [Users, "bg-secondary text-secondary-foreground"],
};

export function NotificationCenter() {
  const { notificationList, notifications, markRead, readNotification } = useMiniOps();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const navigate = useNavigate();
  const items = tab === "unread" ? notificationList.filter((n) => !n.read) : notificationList;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative grid size-control place-items-center rounded-full bg-card transition-colors hover:bg-accent"
          aria-label={`Notifications${notifications ? `, ${notifications} unread` : ""}`}
        >
          <Bell className="size-4" />
          {notifications > 0 && (
            <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-5 text-primary-foreground">
              {notifications}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={8}
        className="w-[calc(100vw-16px)] overflow-hidden rounded-3xl border-0 p-0 shadow-modal sm:w-[400px]"
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-xl font-semibold tracking-tight">Notifications</h2>
          <button
            onClick={markRead}
            disabled={!notifications}
            className="text-xs font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
          >
            Mark all as read
          </button>
        </div>
        <div className="flex gap-1.5 px-5 pb-2">
          {(["all", "unread"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "h-8 cursor-pointer rounded-full px-3.5 text-sm font-semibold capitalize transition-colors",
                tab === t
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-muted",
              )}
            >
              {t}
              {t === "unread" && notifications ? ` (${notifications})` : ""}
            </button>
          ))}
        </div>
        <div className="max-h-[min(520px,65vh)] overflow-y-auto p-1.5">
          {items.length ? (
            items.map((n) => {
              const [Icon, tone] = typeStyle[n.type];
              return (
                <button
                  key={n.id}
                  onClick={() => {
                    readNotification(n.id);
                    setOpen(false);
                    navigate({ to: n.to as never, search: n.search as never });
                  }}
                  className={cn(
                    "flex w-full gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent",
                    !n.read && "bg-primary-soft/50",
                  )}
                >
                  <span
                    className={cn("grid size-10 shrink-0 place-items-center rounded-2xl", tone)}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <b className="truncate text-sm">{n.title}</b>
                      <small className="shrink-0 text-xs text-muted-foreground">{n.ago}</small>
                    </span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">
                      {n.description}
                    </span>
                  </span>
                  {!n.read && (
                    <span
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                      aria-label="Unread"
                    />
                  )}
                </button>
              );
            })
          ) : (
            <div className="px-6 py-12 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-secondary">
                <Check className="size-5" />
              </span>
              <p className="mt-3 text-lg font-semibold">You're all caught up</p>
              <p className="text-xs text-muted-foreground">New activity will appear here.</p>
            </div>
          )}
        </div>
        <button
          onClick={() => {
            setOpen(false);
            navigate({ to: "/notifications" });
          }}
          className="block w-full border-t px-4 py-2.5 text-center text-sm font-semibold text-primary hover:bg-accent"
        >
          View all notifications
        </button>
      </PopoverContent>
    </Popover>
  );
}

export function ProfileMenu() {
  const { profile, workspaces, activeWorkspace, switchWorkspace, authStatus, signOut } =
    useMiniOps();
  const navigate = useNavigate();
  async function handleSignOut() {
    if (authStatus !== "signedIn") {
      toast.info("Signed out (demo only).");
      navigate({ to: "/" });
      return;
    }
    try {
      await signOut();
      toast.success("Signed out");
    } catch {
      toast.info("Signed out on this device.");
    }
    navigate({ to: "/" });
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Account menu"
        >
          <UserAvatar
            id={profile.id}
            name={profile.name}
            className="size-9 bg-primary text-primary-foreground"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 p-2 font-normal">
          <UserAvatar id={profile.id} name={profile.name} className="size-10" />
          <span className="min-w-0">
            <b className="block truncate text-sm">{profile.name}</b>
            <small className="block truncate text-xs text-muted-foreground">{profile.title}</small>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>
          <UserRound /> View Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
          <Settings /> Settings
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <ArrowLeftRight className="mr-2 size-4" /> Switch Workspace
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-52">
            {workspaces.map((w) => (
              <DropdownMenuItem
                key={w.id}
                onSelect={() => {
                  switchWorkspace(w.id);
                  navigate({ to: "/app" });
                }}
              >
                <Check className={cn("text-primary", w.id !== activeWorkspace.id && "opacity-0")} />
                {w.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={() => navigate({ to: "/employee" })}>
          <Repeat /> Switch to Employee View
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut /> Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
