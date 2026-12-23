import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock3, Plus, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { Metric, PageHeader, Status } from "@/components/miniops/core";
import { formatDisplayDate, thisWeek, toIso } from "@/components/miniops/date-time";
import { UserAvatar } from "@/components/miniops/header";
import { money, type Project } from "@/data/mock";
import { fmtHours } from "@/lib/hours";
import { cn } from "@/lib/utils";
import { ErrorState } from "./projects";
import { useMiniOps, type Member, type TaskItem, type TimeItem } from "./store";

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const isOpen = (p: Project) => p.status !== "Completed" && p.status !== "Cancelled";

export function Dashboard() {
  const {
    projects,
    projectsState,
    taskList,
    tasksState,
    members,
    teamState,
    timeList,
    timeState,
    expenseList,
    expensesState,
    activeWorkspace,
    profile,
    chatUnread,
    live,
    can,
  } = useMiniOps();
  const navigate = useNavigate();
  const showMoney = can("financials") && can("projects");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const title = `${greeting}, ${profile.name.split(" ")[0]}`;

  const error = projectsState.error ?? tasksState.error;
  if (error)
    return (
      <>
        <PageHeader title={title} description={activeWorkspace.name} />
        <ErrorState
          what="your overview"
          message={error}
          onRetry={() => {
            projectsState.retry();
            tasksState.retry();
          }}
        />
      </>
    );
  if ([projectsState, tasksState, teamState, timeState, expensesState].some((s) => s.loading))
    return <DashboardSkeleton title={title} description={activeWorkspace.name} />;

  const today = toIso(new Date());
  // A task split into sub-tasks is counted through its sub-tasks, not twice.
  const tasks = taskList.filter((t) => !t.subtasks.length);
  const open = tasks.filter((t) => t.status !== "Done");
  const overdue = open.filter((t) => t.isOverdue);
  const dueToday = open.filter((t) => t.dueDate === today);
  const inProgress = open.filter((t) => t.status === "In Progress");

  const activeProjects = projects.filter(isOpen);
  const attention = showMoney ? activeProjects.filter((p) => p.health !== "Healthy") : [];
  const revenue = sum(projects.map((p) => p.revenue));
  const cost = sum(projects.map((p) => p.cost));
  const profit = sum(projects.map((p) => p.profit));
  const percentOfRevenue = (v: number) => (revenue ? `${((v / revenue) * 100).toFixed(1)}%` : "—");

  const week = thisWeek();
  const weekEntries = timeList.filter((e) => e.date >= week.from && e.date <= week.to);
  const weekHours = sum(weekEntries.map((e) => e.hours));
  const capacity = sum(members.map((m) => m.weeklyCapacity));
  const monthSpend = sum(
    expenseList
      .filter((e) => e.date.slice(0, 7) === today.slice(0, 7) && e.status !== "Rejected")
      .map((e) => e.amount),
  );

  const issues = [
    overdue.length && `${plural(overdue.length, "task")} overdue`,
    attention.length &&
      `${plural(attention.length, "project")} ${attention.length === 1 ? "needs" : "need"} attention`,
  ].filter(Boolean);

  const showTasks = !live || can("tasks");
  const facts: { label: string; value: string | number; to: string; show: boolean }[] = [
    { label: "Due today", value: dueToday.length, to: "/tasks", show: showMoney && showTasks },
    { label: "In progress", value: inProgress.length, to: "/tasks", show: showMoney && showTasks },
    { label: "Overdue", value: overdue.length, to: "/tasks", show: showMoney && showTasks },
    {
      label: "Active projects",
      value: activeProjects.length,
      to: "/projects",
      show: !live || can("projects"),
    },
    { label: "Team members", value: members.length, to: "/team", show: true },
    { label: "Unread messages", value: chatUnread, to: "/chat", show: true },
    {
      label: "Expenses this month",
      value: money(monthSpend),
      to: "/expenses",
      show: !live || can("expenses"),
    },
  ];

  return (
    <>
      <PageHeader
        title={title}
        description={issues.length ? `${issues.join(", ")}.` : "Nothing is overdue or at risk."}
        action={
          <Button asChild>
            <Link to="/tasks">
              <Plus /> New task
            </Link>
          </Button>
        }
      />

      <div className="metric-grid">
        {showMoney ? (
          <>
            <Metric
              label="Contract revenue"
              value={money(revenue)}
              hint={plural(projects.length, "project")}
              onClick={() => navigate({ to: "/projects" })}
            />
            <Metric
              label="Cost to date"
              value={money(cost)}
              hint={`${percentOfRevenue(cost)} of revenue`}
              onClick={() => navigate({ to: "/projects" })}
            />
            <Metric
              label="Profit"
              value={money(profit)}
              hint={`${percentOfRevenue(profit)} margin`}
              onClick={() => navigate({ to: "/projects" })}
            />
          </>
        ) : (
          <>
            <Metric
              label="Due today"
              value={dueToday.length}
              hint={`${plural(open.length, "open task")} in total`}
              onClick={() => navigate({ to: "/tasks" })}
            />
            <Metric
              label="In progress"
              value={inProgress.length}
              hint="Being worked on now"
              onClick={() => navigate({ to: "/tasks" })}
            />
            <Metric
              label="Overdue"
              value={overdue.length}
              hint={overdue.length ? "Past the due date" : "Nothing is late"}
              onClick={() => navigate({ to: "/tasks" })}
            />
          </>
        )}
        <Metric
          label="Logged this week"
          value={fmtHours(weekHours)}
          hint={`of ${fmtHours(capacity)} team capacity`}
          onClick={() => navigate({ to: "/time" })}
        />
      </div>

      <nav
        aria-label="Workspace at a glance"
        className="mt-3 flex flex-wrap gap-x-1 gap-y-1 rounded-2xl border bg-card p-1.5"
      >
        {facts
          .filter((f) => f.show)
          .map((f) => (
            <Link
              key={f.label}
              to={f.to}
              className="flex h-control items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {f.label}
              <b className="font-semibold tabular-nums text-foreground">{f.value}</b>
            </Link>
          ))}
      </nav>

      <div className="mt-3 grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 gap-3">
          {showMoney && <Profitability projects={activeProjects} />}
          {showTasks && <UpcomingTasks tasks={open} today={today} />}
        </div>
        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-1">
          <NeedsAttention projects={attention} overdue={overdue} />
          <TeamThisWeek members={members} entries={weekEntries} tasks={open} />
          <TeamActivity tasks={tasks} entries={timeList} />
        </div>
      </div>
    </>
  );
}

function More({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
    >
      {children}
      <ArrowRight className="size-3" />
    </Link>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

/** Revenue against cost for the largest open projects, on one scale. */
function Profitability({ projects }: { projects: Project[] }) {
  const rows = [...projects].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const max = Math.max(...rows.flatMap((p) => [p.revenue, p.cost]), 1);
  const columns =
    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_4rem_5.5rem]";
  return (
    <Panel
      title={
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          Project profitability
          <span className="flex gap-3 text-xs font-normal text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-xs bg-chart-1" /> Revenue
            </span>
            <span className="flex items-center gap-1.5">
              <i className="size-2 rounded-xs bg-chart-2" /> Cost
            </span>
          </span>
        </span>
      }
      action={<More to="/projects">All projects</More>}
    >
      {rows.length ? (
        <>
          <div
            aria-hidden="true"
            className={cn(columns, "hidden border-b py-1.5 text-xs text-muted-foreground md:grid")}
          >
            <span className="col-span-2">Project</span>
            <span className="text-right">Margin</span>
            <span>Health</span>
          </div>
          <ul className="divide-y divide-border/60">
            {rows.map((p) => (
              <li key={p.id}>
                <Link
                  to="/projects/$projectSlug"
                  params={{ projectSlug: p.id }}
                  className={cn(
                    columns,
                    "gap-y-2 py-2 transition-colors hover:bg-surface-subtle md:gap-y-0",
                  )}
                >
                  <span className="min-w-0">
                    <b className="block truncate text-sm font-medium">{p.name}</b>
                    <small className="block truncate text-xs text-muted-foreground">
                      {p.client || "No client"}
                    </small>
                  </span>
                  <span className="order-last col-span-2 grid gap-1 md:order-none md:col-span-1">
                    <Bar label="Revenue" value={p.revenue} max={max} className="bg-chart-1" />
                    <Bar label="Cost" value={p.cost} max={max} className="bg-chart-2" />
                  </span>
                  <span className="hidden text-right text-sm font-medium tabular-nums md:block">
                    <span className="sr-only">Margin </span>
                    {p.margin}%
                  </span>
                  <span>
                    <Status>{p.health}</Status>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty>No open projects yet.</Empty>
      )}
    </Panel>
  );
}

function Bar({
  label,
  value,
  max,
  className,
}: {
  label: string;
  value: number;
  max: number;
  className: string;
}) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={cn("h-2 shrink-0 rounded-r-sm", className)}
        // The longest bar stops short of the edge so its amount still fits beside it.
        style={{ width: `calc((100% - 5.5rem) * ${Math.max(value, 0) / max})` }}
      />
      <span className="text-xs leading-none tabular-nums text-secondary-foreground">
        <span className="sr-only">{label} </span>
        {money(value)}
      </span>
    </span>
  );
}

/** Late tasks first, then by due date; tasks without a date come last. */
function UpcomingTasks({ tasks, today }: { tasks: TaskItem[]; today: string }) {
  const rows = [...tasks]
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))
    .slice(0, 7);
  const due = (t: TaskItem) =>
    t.dueDate === today ? "Today" : t.dueDate ? formatDisplayDate(t.dueDate) : "No date";
  return (
    <Panel title="Upcoming tasks" action={<More to="/tasks">All tasks</More>}>
      {rows.length ? (
        <ul className="divide-y divide-border/60">
          {rows.map((t) => (
            <li key={t.slug}>
              <Link
                to="/tasks/$taskSlug"
                params={{ taskSlug: t.slug }}
                className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-surface-subtle"
              >
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-medium">{t.title}</b>
                  <small className="block truncate text-xs text-muted-foreground">
                    {t.projectName || "No project"}
                  </small>
                </span>
                {t.assigneeName && (
                  <span title={t.assigneeName} className="hidden sm:block">
                    <UserAvatar
                      id={String(t.assignee)}
                      name={t.assigneeName}
                      className="size-6.5 text-[11px]"
                    />
                  </span>
                )}
                <span className="hidden w-24 sm:block">
                  <Status>{t.status}</Status>
                </span>
                <span
                  className={cn(
                    "w-24 shrink-0 text-right text-sm tabular-nums text-muted-foreground",
                    t.isOverdue && "font-medium text-destructive",
                  )}
                >
                  {t.isOverdue && <span className="sr-only">Overdue, </span>}
                  {due(t)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No open tasks.</Empty>
      )}
    </Panel>
  );
}

function attentionReason(p: Project) {
  if (p.profit < 0) return `Cost is ${money(-p.profit)} over revenue`;
  if (p.budgetUsed > 100 || p.budgetUsed > p.progress + 10)
    return `${p.budgetUsed}% of budget used at ${p.progress}% progress`;
  return `Margin is down to ${p.margin}%`;
}

function NeedsAttention({ projects, overdue }: { projects: Project[]; overdue: TaskItem[] }) {
  const oldest = overdue
    .map((t) => t.dueDate ?? "")
    .filter(Boolean)
    .sort()[0];
  const row = "flex gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-subtle";
  const icon = <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />;
  return (
    <Panel title="Needs attention">
      {projects.length || overdue.length ? (
        <ul className="divide-y divide-border/60">
          {projects.slice(0, 4).map((p) => (
            <li key={p.id}>
              <Link to="/projects/$projectSlug" params={{ projectSlug: p.id }} className={row}>
                {icon}
                <span className="min-w-0">
                  <b className="block truncate text-sm font-medium">{p.name}</b>
                  <small className="block text-xs text-muted-foreground">
                    {attentionReason(p)}
                  </small>
                </span>
              </Link>
            </li>
          ))}
          {overdue.length > 0 && (
            <li>
              <Link to="/tasks" className={row}>
                {icon}
                <span className="min-w-0">
                  <b className="block text-sm font-medium">
                    {plural(overdue.length, "overdue task")}
                  </b>
                  {oldest && (
                    <small className="block text-xs text-muted-foreground">
                      Oldest was due {formatDisplayDate(oldest)}
                    </small>
                  )}
                </span>
              </Link>
            </li>
          )}
        </ul>
      ) : (
        <Empty>Everything is on track.</Empty>
      )}
    </Panel>
  );
}

/** Hours logged this week against each person's capacity, and what they're working on. */
function TeamThisWeek({
  members,
  entries,
  tasks,
}: {
  members: Member[];
  entries: TimeItem[];
  tasks: TaskItem[];
}) {
  const rows = members
    .map((m) => {
      const mine = tasks.filter((t) => t.assignee === m.id);
      return {
        member: m,
        hours: sum(entries.filter((e) => e.member === m.id).map((e) => e.hours)),
        task: mine.find((t) => t.status === "In Progress") ?? mine[0],
      };
    })
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 6);
  return (
    <Panel title="Team this week" action={<More to="/team">Team</More>}>
      {rows.length ? (
        <ul className="py-1.5">
          {rows.map(({ member: m, hours, task }) => (
            <li key={m.id} className="flex items-center gap-2.5 px-4 py-1.5">
              <UserAvatar id={String(m.id)} name={m.name} className="size-6.5 text-[11px]" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{m.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {fmtHours(hours)} of {m.weeklyCapacity}h
                  </span>
                </span>
                <span className="my-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn(
                      "block h-full rounded-full",
                      hours > m.weeklyCapacity ? "bg-destructive" : "bg-primary",
                    )}
                    style={{
                      width: `${m.weeklyCapacity ? Math.min(100, (hours / m.weeklyCapacity) * 100) : 0}%`,
                    }}
                  />
                </span>
                <small className="block truncate text-xs text-muted-foreground">
                  {task ? task.title : "No open tasks"}
                </small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No team members yet.</Empty>
      )}
    </Panel>
  );
}

/** The latest finished tasks and logged time. */
function TeamActivity({ tasks, entries }: { tasks: TaskItem[]; entries: TimeItem[] }) {
  const events = [
    ...tasks.flatMap((t) =>
      t.completedAt
        ? [
            {
              key: `task-${t.slug}`,
              at: t.completedAt,
              icon: <CheckCircle2 className="size-4 text-positive" />,
              text: `${t.assigneeName || "Someone"} completed ${t.title}`,
              project: t.projectName,
            },
          ]
        : [],
    ),
    ...entries.map((e) => ({
      key: `time-${e.slug}`,
      at: e.createdAt,
      icon: <Clock3 className="size-4 text-info" />,
      text: `${e.memberName} logged ${fmtHours(e.hours)}${e.description ? ` on ${e.description}` : ""}`,
      project: e.projectName || "Agency overhead",
    })),
  ]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 5);
  return (
    <Panel title="Team activity" action={<More to="/activity">Activity</More>}>
      {events.length ? (
        <ul className="py-1.5">
          {events.map((e) => (
            <li key={e.key} className="flex gap-2.5 px-4 py-1.5">
              <span className="mt-0.5 shrink-0">{e.icon}</span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm">{e.text}</span>
                <small className="block truncate text-xs text-muted-foreground">{e.project}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Finished tasks and logged time show up here.</Empty>
      )}
    </Panel>
  );
}

function DashboardSkeleton({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div aria-busy="true" aria-label="Loading your overview">
        <div className="metric-grid">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    </>
  );
}
