import { Link, useNavigate } from "@tanstack/react-router";
import type { PermissionModule } from "@/lib/api";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  MessageSquare,
  FolderKanban,
  Check,
  CheckSquare,
  ChevronsUpDown,
  ChevronLeft,
  Clock3,
  Command,
  LayoutDashboard,
  Menu,
  Plus,
  Receipt,
  Search,
  Settings,
  Users,
  BriefcaseBusiness,
} from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AppNav, type NavEntry } from "@/components/ui/app-nav";
import { PageHeading } from "@/components/ui/page-heading";
import { StatCard } from "@/components/ui/stat-card";
import { StatusPill } from "@/components/ui/status-pill";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMiniOps, useNeeds } from "@/features/store";
import { NotificationCenter, ProfileMenu } from "./header";
import { ViewSwitcher } from "./view-switcher";
import { cn } from "@/lib/utils";
import { CURRENCIES, browserTimezone, timezoneOptions } from "@/lib/workspace-options";
import { SearchableSelect } from "./select-search";

// `module`: hidden when the member has no access to it.
type EmployerLink = NavEntry & { module?: PermissionModule };
const NAV_GROUPS: { label?: string; items: EmployerLink[] }[] = [
  {
    items: [
      { to: "/app", label: "Overview", icon: LayoutDashboard },
      { to: "/chat", label: "Chat", icon: MessageSquare },
    ],
  },
  {
    label: "Work",
    items: [
      { to: "/projects", label: "Projects", icon: FolderKanban, module: "projects" },
      { to: "/tasks", label: "Tasks", icon: CheckSquare, module: "tasks" },
      { to: "/time", label: "Time", icon: Clock3, module: "time" },
    ],
  },
  {
    label: "Business",
    items: [
      { to: "/clients", label: "Clients", icon: BriefcaseBusiness, module: "clients" },
      { to: "/expenses", label: "Expenses", icon: Receipt, module: "expenses" },
    ],
  },
  { label: "People", items: [{ to: "/team", label: "Team", icon: Users }] },
];
const SETTINGS_LINK: NavEntry = { to: "/settings", label: "Settings", icon: Settings };

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/app"
      className={cn(
        "flex h-full items-center text-white outline-white!",
        compact && "justify-center",
      )}
    >
      <Brand compact={compact} />
    </Link>
  );
}

function WorkspacePicker({ compact = false }: { compact?: boolean }) {
  const { workspaces, activeWorkspace, switchWorkspace, createWorkspace } = useMiniOps();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("Web Development");
  const [currency, setCurrency] = useState("USD");
  const [timezone, setTimezone] = useState(browserTimezone);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createWorkspace({ name: name.trim(), industry, currency, timezone });
    setName("");
    setCreating(false);
    navigate({ to: "/app" });
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn(
              "mb-3 flex w-full items-center gap-2.5 rounded-2xl bg-white/10 p-2 text-left text-white outline-white! transition-colors hover:bg-white/15",
              compact && "mx-auto size-11 justify-center p-0",
            )}
            title="Switch workspace"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white text-sm font-bold text-sidebar">
              {activeWorkspace.name.charAt(0)}
            </span>
            {!compact && (
              <>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-semibold leading-tight">
                    {activeWorkspace.name}
                  </b>
                  <small className="block text-xs font-normal text-sidebar-foreground">
                    {activeWorkspace.role}
                  </small>
                </span>
                <ChevronsUpDown className="size-4 text-sidebar-foreground" />
              </>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel>Your Workspaces</DropdownMenuLabel>
          {workspaces.map((workspace) => (
            <DropdownMenuItem
              key={workspace.id}
              onSelect={() => {
                switchWorkspace(workspace.id);
                navigate({ to: "/app" });
              }}
              className="grid grid-cols-[16px_minmax(0,1fr)]"
            >
              <Check
                className={cn(
                  "size-4 text-primary",
                  workspace.id !== activeWorkspace.id && "opacity-0",
                )}
              />
              <span className="truncate">{workspace.name}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreating(true)}>
            <Plus /> Create Workspace
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent side="right">
          <form onSubmit={submit}>
            <DialogHeader>
              <DialogTitle>Create workspace</DialogTitle>
              <DialogDescription>
                Set up a separate space for another agency or business.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-5 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <Label htmlFor="workspace-name">Agency / Workspace Name</Label>
                <Input
                  id="workspace-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </label>
              <label>
                <Label>Industry</Label>
                <Select value={industry} onValueChange={setIndustry}>
                  <SelectTrigger className="mt-1.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "Web Development",
                      "UX/UI Design",
                      "Branding",
                      "Marketing",
                      "Software Development",
                      "IT Services",
                      "Consulting",
                      "Creative Agency",
                    ].map((item) => (
                      <SelectItem value={item} key={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label>
                <Label>Default Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="mt-1.5 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem value={c.value} key={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <div className="sm:col-span-2">
                <Label>Timezone</Label>
                <SearchableSelect
                  className="mt-1.5"
                  aria-label="Timezone"
                  options={timezoneOptions()}
                  value={timezone}
                  onChange={(v) => v && setTimezone(v)}
                  searchPlaceholder="Search city or offset…"
                />
              </div>
              <label className="sm:col-span-2">
                <Label htmlFor="workspace-logo">Logo (optional)</Label>
                <Input id="workspace-logo" type="file" accept="image/*" className="mt-1.5" />
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreating(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Workspace</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Nav({ close, compact = false }: { close?: () => void; compact?: boolean }) {
  const { live, can, chatUnread } = useMiniOps();
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items
      .filter(({ module }) => !live || !module || can(module))
      .map((item) => (item.to === "/chat" ? { ...item, badge: chatUnread } : item)),
  }));
  return <AppNav groups={groups} footer={SETTINGS_LINK} compact={compact} onNavigate={close} />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch(true);
      }
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);
  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "fixed inset-y-3 left-3 z-30 hidden overflow-hidden rounded-3xl bg-sidebar py-4 transition-[width] duration-200 ease-out lg:flex lg:flex-col",
          collapsed ? "w-[72px] px-3" : "w-60 px-3",
        )}
      >
        <div className={cn("mb-4 h-10", !collapsed && "px-1.5")}>
          <Logo compact={collapsed} />
        </div>
        <WorkspacePicker compact={collapsed} />
        <Nav compact={collapsed} />
        <div className="pt-1">
          <Button
            variant="ghost"
            size="icon"
            className="w-full text-sidebar-foreground outline-white! hover:bg-white/10 hover:text-white"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft
              className={cn("transition-transform duration-200", collapsed && "rotate-180")}
            />
          </Button>
        </div>
      </aside>
      <div
        className={cn(
          "min-w-0 transition-[padding] duration-200 ease-out",
          collapsed ? "lg:pl-[84px]" : "lg:pl-[252px]",
        )}
      >
        <header className="sticky top-0 z-20 mx-auto flex h-16 max-w-[2200px] items-center justify-between bg-background/90 px-4 backdrop-blur md:px-6">
          <div className="lg:hidden">
            <Sheet open={navOpen} onOpenChange={setNavOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open navigation">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="flex w-72 flex-col border-0 bg-sidebar p-4 text-white"
              >
                <SheetTitle className="mb-2 h-10">
                  <Logo />
                </SheetTitle>
                <WorkspacePicker />
                <Nav close={() => setNavOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
          <Button
            onClick={() => setSearch(true)}
            variant="outline"
            className="hidden w-80 justify-start gap-2 border-transparent font-normal text-muted-foreground md:flex"
          >
            <Search className="size-4" />
            Search MiniOps <kbd className="ml-auto">⌘K</kbd>
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <Button
              onClick={() => setSearch(true)}
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Search"
            >
              <Search className="size-4" />
            </Button>
            <ViewSwitcher currentView="employer" />
            <ThemeToggle />
            <NotificationCenter />
            <ProfileMenu />
          </div>
        </header>
        <main className="mx-auto max-w-[2200px] p-4 md:px-6 md:pb-8 md:pt-2">{children}</main>
      </div>
      <CommandSearch open={search} setOpen={setSearch} />
    </div>
  );
}

function CommandSearch({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  useNeeds(...(open ? (["projects", "clients", "members", "tasks", "expenses"] as const) : []));
  const [q, setQ] = useState("");
  const { projects, clients, team, tasks, expenses } = useMiniOps();
  const results = [
    ...projects.map((x) => ({ label: x.name, type: "Project", to: "/projects/" + x.id })),
    ...clients.map((x) => ({
      label: String(x[1] ?? ""),
      type: "Client",
      to: "/clients/" + String(x[0] ?? ""),
    })),
    ...team.map((x) => ({
      label: String(x[1] ?? ""),
      type: "Team",
      to: "/team/" + String(x[0] ?? ""),
    })),
    ...tasks.map((x) => ({ label: String(x[0] ?? ""), type: "Task", to: "/tasks" })),
    ...expenses.map((x) => ({ label: String(x[0] ?? ""), type: "Expense", to: "/expenses" })),
  ]
    .filter((x) => x.label.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 8);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-[20%] translate-y-0 p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Search MiniOps</DialogTitle>
          <DialogDescription>Search the current workspace.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center border-b px-4">
          <Search className="size-4 text-muted-foreground" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects, clients, team, tasks and expenses…"
            className="border-0 shadow-none focus-visible:ring-0"
          />
          <Command className="size-4" />
        </div>
        <div className="max-h-80 overflow-auto p-2">
          {results.length ? (
            results.map((r, i) => (
              <a
                key={i}
                href={r.to}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-accent"
              >
                <span>{r.label}</span>
                <small className="text-muted-foreground">{r.type}</small>
              </a>
            ))
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No results in this workspace.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return <PageHeading title={title} description={description} actions={action} />;
}
export const SummaryCard = StatCard;
export const Metric = StatCard;
export const Status = StatusPill;

/** One card in the phone list that replaces a table on small screens. */
export function MobileCard({ children }: { children: ReactNode }) {
  return <div className="rounded-3xl bg-card p-5">{children}</div>;
}

/** A small label with its value, shown inside a MobileCard. */
export function MobileField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-sm font-medium">{children}</dd>
    </div>
  );
}
