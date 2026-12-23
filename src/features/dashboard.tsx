import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/miniops/core";
import { TaskDueDate, TaskPriority, TaskStatus } from "@/components/miniops/inline-edit";
import { formatDisplayDate, fromIso, thisWeek, toIso } from "@/components/miniops/date-time";
import { UserAvatar } from "@/components/miniops/header";
import { money, type Project } from "@/data/mock";
import { TASK_STATUSES } from "@/lib/api";
import { fmtHours } from "@/lib/hours";
import { cn } from "@/lib/utils";
import { ErrorState } from "./projects";
import { useMiniOps, type Member, type TaskItem, type TimeItem } from "./store";

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const compactMoney = (v: number) => (v >= 10000 ? `${money(Math.round(v / 1000))}k` : money(v));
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
    live,
    can,
  } = useMiniOps();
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
    return <DashboardSkeleton title={title} />;

  const today = toIso(new Date());
  // A task split into sub-tasks is counted through its sub-tasks, not twice.
  const tasks = taskList.filter((t) => !t.subtasks.length);
  const open = tasks.filter((t) => t.status !== "Done");
  const overdue = open.filter((t) => t.isOverdue);

  const activeProjects = projects.filter(isOpen);
  const attention = showMoney ? activeProjects.filter((p) => p.health !== "Healthy") : [];

  const week = thisWeek();
  const weekEntries = timeList.filter((e) => e.date >= week.from && e.date <= week.to);
  const weekHours = sum(weekEntries.map((e) => e.hours));
  const capacity = sum(members.map((m) => m.weeklyCapacity));
  const pending = expenseList.filter((e) => e.status === "Pending");
  const monthSpend = sum(
    expenseList
      .filter((e) => e.date.slice(0, 7) === today.slice(0, 7) && e.status !== "Rejected")
      .map((e) => e.amount),
  );

  const issues = overdue.length + attention.length;
  const showTasks = !live || can("tasks");

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-1">
        <div>
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight md:text-[2rem]">
            {title}
          </h1>
          <p className="mt-0.5 text-base text-muted-foreground">
            {issues
              ? `${plural(issues, "thing")} ${issues === 1 ? "needs" : "need"} your attention today.`
              : "Nothing is late or at risk today."}
          </p>
        </div>
        <Button asChild>
          <Link to="/tasks">
            <Plus /> New task
          </Link>
        </Button>
      </header>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          {showMoney ? <ProfitPanel projects={projects} /> : <WorkloadPanel tasks={open} />}
        </div>
        <div className="grid min-w-0 grid-cols-2 content-start gap-4 xl:col-span-4 xl:grid-rows-[1fr_auto]">
          <NeedsAttention
            projects={attention}
            overdue={overdue}
            allClear={
              showMoney ? "Every project is within budget and no task is late." : "No task is late."
            }
          />
          <Tile to="/time" label="Logged this week" value={fmtHours(weekHours)}>
            <Meter value={weekHours} max={capacity} />
            {fmtHours(capacity)} available
          </Tile>
          {!live || can("expenses") ? (
            <Tile to="/expenses" label="Expenses this month" value={money(monthSpend)}>
              {pending.length
                ? `${pending.length} waiting for approval`
                : "Nothing waiting for approval"}
            </Tile>
          ) : (
            <Tile to="/projects" label="Active projects" value={activeProjects.length}>
              {plural(members.length, "team member")}
            </Tile>
          )}
        </div>

        {showTasks && (
          <div className="min-w-0 xl:col-span-7">
            <WorkList tasks={open} today={today} />
          </div>
        )}
        <div className={cn("grid min-w-0 content-start gap-4", showTasks && "xl:col-span-5")}>
          <TeamWeek members={members} entries={weekEntries} from={week.from} today={today} />
          <TeamActivity tasks={tasks} entries={timeList} />
        </div>
      </div>
    </div>
  );
}

const CARD = "min-w-0 rounded-3xl bg-card";

function CardHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </div>
  );
}

function More({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="rounded-md text-sm font-medium text-muted-foreground hover:text-primary hover:underline"
    >
      {children}
    </Link>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}

function Tile({
  to,
  label,
  value,
  children,
}: {
  to: string;
  label: string;
  value: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={cn(CARD, "flex flex-col p-5 transition-shadow hover:ring-2 hover:ring-primary/25")}
    >
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <strong className="mt-1 text-[1.75rem] font-semibold leading-9 tracking-tight">
        {value}
      </strong>
      <span className="mt-auto pt-2 text-xs text-muted-foreground">{children}</span>
    </Link>
  );
}

function Meter({ value, max }: { value: number; max: number }) {
  return (
    <span className="mb-1.5 block h-2 overflow-hidden rounded-full bg-primary-soft">
      <span
        className="block h-full rounded-full bg-primary"
        style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }}
      />
    </span>
  );
}

/** The one saturated panel: a headline on the left, one column per item on the right. */
function LeadPanel({
  label,
  value,
  detail,
  legend,
  children,
}: {
  label: string;
  value: string;
  detail: ReactNode;
  legend?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex h-full flex-col gap-6 rounded-3xl bg-lead p-5 text-white md:p-7 lg:flex-row lg:gap-8">
      <div className="flex shrink-0 flex-col lg:w-60">
        <h2 className="text-base font-medium text-lead-muted lg:line-clamp-2">{label}</h2>
        <p className="mt-1 text-5xl font-semibold leading-none tracking-tighter md:text-[3.5rem]">
          {value}
        </p>
        <div className="mt-4 text-sm leading-relaxed text-lead-muted">{detail}</div>
        {legend && <div className="mt-4 flex gap-4 text-xs lg:mt-auto lg:pt-4">{legend}</div>}
      </div>
      <div className="flex h-64 min-w-0 items-stretch gap-1.5 sm:gap-3 lg:h-auto lg:min-h-72 lg:flex-1">
        {children}
      </div>
    </section>
  );
}

function Swatch({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <i className={cn("size-2.5 rounded-full", className)} />
      {children}
    </span>
  );
}

/** Each column is a project's revenue, split into what it cost and what is left. */
function ProfitPanel({ projects }: { projects: Project[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const rows = [...projects]
    .filter((p) => p.status !== "Cancelled")
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);
  const active = rows.find((p) => p.id === activeId);
  const revenue = active?.revenue ?? sum(projects.map((p) => p.revenue));
  const cost = active?.cost ?? sum(projects.map((p) => p.cost));
  const profit = revenue - cost;
  const max = Math.max(...rows.flatMap((p) => [p.revenue, p.cost]), 1);
  const height = (v: number) => `${(v / max) * 100}%`;

  return (
    <LeadPanel
      label={active ? active.name : "Profit across all projects"}
      value={money(profit)}
      detail={
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {[
            ["Revenue", money(revenue)],
            ["Cost", money(cost)],
            ["Margin", revenue ? `${((profit / revenue) * 100).toFixed(1)}%` : "No revenue yet"],
            ...(active
              ? []
              : [["Active projects", `${projects.filter(isOpen).length} of ${projects.length}`]]),
          ].map(([term, amount]) => (
            <div key={term} className="contents">
              <dt>{term}</dt>
              <dd className="font-semibold text-white">{amount}</dd>
            </div>
          ))}
        </dl>
      }
      legend={
        <>
          <Swatch className="bg-white">Profit</Swatch>
          <Swatch className="bg-lead-cost">Cost</Swatch>
          {rows.some((p) => p.cost > p.revenue) && (
            <Swatch className="bg-lead-loss">Over revenue</Swatch>
          )}
          {projects.length > rows.length && <span>Largest {rows.length} shown</span>}
        </>
      }
    >
      {rows.length ? (
        rows.map((p) => (
          <Link
            key={p.id}
            to="/projects/$projectSlug"
            params={{ projectSlug: p.id }}
            aria-label={`${p.name}: ${money(p.revenue)} revenue, ${money(p.cost)} cost, ${money(p.revenue - p.cost)} profit`}
            onMouseEnter={() => setActiveId(p.id)}
            onMouseLeave={() => setActiveId(null)}
            onFocus={() => setActiveId(p.id)}
            onBlur={() => setActiveId(null)}
            className={cn(
              "flex min-w-0 flex-1 flex-col rounded-2xl outline-offset-4 outline-white! transition-opacity",
              active && active.id !== p.id && "opacity-45",
            )}
          >
            <span className="flex min-h-0 flex-1 flex-col justify-end gap-0.5">
              <span className="pb-1.5 text-center text-xs font-semibold sm:text-sm">
                {compactMoney(p.revenue)}
              </span>
              <span
                className="block shrink rounded-t-xl rounded-b-sm bg-white"
                style={{ height: height(Math.max(p.revenue - p.cost, 0)) }}
              />
              {p.cost > p.revenue && (
                <span
                  className="block shrink rounded-t-xl rounded-b-sm bg-lead-loss"
                  style={{ height: height(p.cost - p.revenue) }}
                />
              )}
              <span
                className="block shrink rounded-b-xl rounded-t-sm bg-lead-cost"
                style={{ height: height(Math.min(p.cost, p.revenue)) }}
              />
            </span>
            <span className="mt-2.5 line-clamp-3 h-12 text-center text-xs leading-4 text-lead-muted max-sm:text-[11px]">
              {p.name}
            </span>
          </Link>
        ))
      ) : (
        <LeadEmpty to="/projects">Add a project to see what it earns.</LeadEmpty>
      )}
    </LeadPanel>
  );
}

function LeadEmpty({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="grid w-full place-items-center rounded-2xl border-2 border-dashed border-lead-cost p-6 text-center text-sm font-medium hover:border-white"
    >
      {children}
    </Link>
  );
}

/** Shown instead of profit to people who can't see financials: open tasks by status. */
function WorkloadPanel({ tasks }: { tasks: TaskItem[] }) {
  const columns = TASK_STATUSES.filter((s) => s !== "Done").map((status) => ({
    status,
    count: tasks.filter((t) => t.status === status).length,
  }));
  const max = Math.max(...columns.map((c) => c.count), 1);
  return (
    <LeadPanel
      label="Open tasks"
      value={String(tasks.length)}
      detail="Everything that isn't done yet, by status."
    >
      {tasks.length ? (
        columns.map(({ status, count }) => (
          <div key={status} className="flex min-w-0 flex-1 flex-col">
            <span className="flex min-h-0 flex-1 flex-col justify-end">
              <span className="pb-1.5 text-center text-sm font-semibold tabular-nums">{count}</span>
              <span
                className="block min-h-1 shrink rounded-xl bg-white"
                style={{ height: `${(count / max) * 100}%` }}
              />
            </span>
            <span className="mt-2.5 text-center text-xs text-lead-muted">{status}</span>
          </div>
        ))
      ) : (
        <LeadEmpty to="/tasks">No open tasks. Add one to get going.</LeadEmpty>
      )}
    </LeadPanel>
  );
}

function attentionReason(p: Project) {
  if (p.profit < 0) return `Cost is ${money(-p.profit)} over revenue`;
  if (p.budgetUsed > 100 || p.budgetUsed > p.progress + 10)
    return `${p.budgetUsed}% of budget used, ${p.progress}% done`;
  return `Margin is down to ${p.margin}%`;
}

function NeedsAttention({
  projects,
  overdue,
  allClear,
}: {
  projects: Project[];
  overdue: TaskItem[];
  /** Shown when the list is empty. */
  allClear: string;
}) {
  const items = [
    ...projects.map((p) => ({
      key: p.id,
      title: p.name,
      reason: attentionReason(p),
      link: { to: "/projects/$projectSlug" as const, params: { projectSlug: p.id } },
    })),
    ...overdue.map((t) => ({
      key: t.slug,
      title: t.title,
      reason: `Was due ${formatDisplayDate(t.dueDate ?? undefined)}`,
      link: { to: "/tasks/$taskSlug" as const, params: { taskSlug: t.slug } },
    })),
  ];
  const shown = items.slice(0, 4);
  return (
    <section
      className={cn(
        "min-w-0 col-span-2 rounded-3xl p-5",
        items.length ? "bg-notice" : "bg-positive-soft",
      )}
    >
      <CardHeader title="Needs attention">
        {items.length > shown.length && (
          <span className="text-sm font-medium">{items.length - shown.length} more</span>
        )}
      </CardHeader>
      {shown.length ? (
        <ul className="-mx-2 mt-2">
          {shown.map((item) => (
            <li key={item.key}>
              <Link
                {...item.link}
                className="block rounded-xl px-2 py-1.5 transition-colors hover:bg-white/60"
              >
                <b className="block truncate text-sm font-semibold">{item.title}</b>
                <span className="block truncate text-sm text-foreground/75">{item.reason}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm">{allClear}</p>
      )}
    </section>
  );
}

const WORK_FILTERS = ["Next up", "Overdue", "Today", "No date"] as const;

/** Open tasks; status, priority and due date change in place. */
function WorkList({ tasks, today }: { tasks: TaskItem[]; today: string }) {
  const [filter, setFilter] = useState<(typeof WORK_FILTERS)[number]>("Next up");
  const groups: Record<(typeof WORK_FILTERS)[number], TaskItem[]> = {
    // Late tasks first, then by due date; tasks without a date come last.
    "Next up": [...tasks].sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")),
    Overdue: tasks.filter((t) => t.isOverdue),
    Today: tasks.filter((t) => t.dueDate === today),
    "No date": tasks.filter((t) => !t.dueDate),
  };
  const rows = groups[filter].slice(0, 8);
  const editable = rows.some((t) => t.canEdit);
  return (
    <section className={cn(CARD, "h-full p-5")}>
      <CardHeader title="Tasks">
        <More to="/tasks">All tasks</More>
      </CardHeader>
      <div role="group" aria-label="Filter tasks" className="mt-3 flex flex-wrap gap-1.5">
        {WORK_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
            className={cn(
              "h-control rounded-full px-3.5 text-sm font-medium transition-colors",
              f === filter
                ? "bg-foreground text-white"
                : "bg-secondary text-secondary-foreground hover:bg-muted",
            )}
          >
            {f} <span className="opacity-70">{groups[f].length}</span>
          </button>
        ))}
      </div>
      {rows.length ? (
        <ul className="mt-3 divide-y">
          {rows.map((t) => (
            <li
              key={t.slug}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 sm:flex-nowrap"
            >
              <span title={t.assigneeName || "Unassigned"} className="shrink-0">
                <UserAvatar
                  id={String(t.assignee)}
                  name={t.assigneeName || "?"}
                  className="size-9"
                />
              </span>
              <Link
                to="/tasks/$taskSlug"
                params={{ taskSlug: t.slug }}
                className="group min-w-0 flex-1 max-sm:basis-[calc(100%-4rem)]"
              >
                <b className="block truncate text-sm font-semibold group-hover:text-primary">
                  {t.title}
                </b>
                <span className="block truncate text-xs text-muted-foreground">
                  {t.projectName || "No project"}
                </span>
              </Link>
              <span className="flex w-20 shrink-0 max-sm:order-1 max-sm:ml-12">
                <TaskPriority task={t} />
              </span>
              <span className="flex shrink-0 max-sm:order-1 sm:w-28">
                <TaskStatus task={t} />
              </span>
              <span
                className={cn(
                  "shrink-0 text-right text-sm tabular-nums text-muted-foreground max-sm:order-1 max-sm:ml-auto sm:w-20",
                  t.isOverdue && "font-semibold text-destructive",
                )}
              >
                <TaskDueDate task={t}>
                  <span>
                    {t.isOverdue && <span className="sr-only">Overdue, </span>}
                    {shortDue(t.dueDate, today)}
                  </span>
                </TaskDueDate>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{filter === "Next up" ? "No open tasks." : "Nothing here."}</Empty>
      )}
      {editable && (
        <p className="border-t pt-3 text-xs text-muted-foreground">
          <span className="pointer-coarse:hidden">
            Double-click a status, priority or date to change it.
          </span>
          <span className="hidden pointer-coarse:inline">
            Tap a status, priority or date to change it.
          </span>
        </p>
      )}
    </section>
  );
}

function shortDue(date: string | null, today: string) {
  if (!date) return "No date";
  if (date === today) return "Today";
  const d = fromIso(date);
  if (!d) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
  });
}

/** Darker means more hours; the number is always printed too. */
function hourTone(hours: number) {
  if (!hours) return "bg-secondary text-transparent";
  if (hours < 3) return "bg-[#d9d2ff] text-foreground";
  if (hours < 6) return "bg-[#a898ff] text-foreground";
  if (hours <= 9) return "bg-primary text-white";
  return "bg-foreground text-white";
}

/** Who worked when: one row per person, one cell per day. */
function TeamWeek({
  members,
  entries,
  from,
  today,
}: {
  members: Member[];
  entries: TimeItem[];
  from: string;
  today: string;
}) {
  const monday = fromIso(from) ?? new Date();
  const days = Array.from({ length: 7 }, (_, i) =>
    toIso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)),
  );
  const rows = members
    .map((m) => {
      const mine = entries.filter((e) => e.member === m.id);
      return {
        member: m,
        total: sum(mine.map((e) => e.hours)),
        byDay: days.map((d) => sum(mine.filter((e) => e.date === d).map((e) => e.hours))),
      };
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);
  return (
    <section className={cn(CARD, "p-5")}>
      <CardHeader title="Team this week">
        <More to="/team">{plural(members.length, "person", "people")}</More>
      </CardHeader>
      {rows.length ? (
        <table className="mt-3 w-full min-w-0! table-fixed border-separate border-spacing-x-1 border-spacing-y-1 text-xs">
          <thead>
            <tr className="text-muted-foreground">
              <th className="w-[34%] font-medium">
                <span className="sr-only">Person</span>
              </th>
              {days.map((d) => (
                <th
                  key={d}
                  scope="col"
                  className={cn("pb-1 font-medium", d === today && "font-bold text-primary")}
                >
                  {fromIso(d)?.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ member: m, total, byDay }) => (
              <tr key={m.id}>
                <th scope="row" className="pr-1 text-left font-normal">
                  <span className="block truncate text-sm font-semibold">{m.name}</span>
                  <span
                    className={cn(
                      "block truncate text-muted-foreground",
                      total > m.weeklyCapacity && "font-semibold text-destructive",
                    )}
                  >
                    {fmtHours(total)} of {m.weeklyCapacity}h
                  </span>
                </th>
                {byDay.map((hours, i) => (
                  <td key={days[i]} className="p-0">
                    <span
                      title={`${m.name}, ${formatDisplayDate(days[i])}: ${fmtHours(hours)}`}
                      className={cn(
                        "grid h-9 place-items-center rounded-lg font-semibold tabular-nums",
                        hourTone(hours),
                      )}
                    >
                      {Number(hours.toFixed(1))}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>No team members yet.</Empty>
      )}
    </section>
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
              person: String(t.assignee),
              name: t.assigneeName || "Someone",
              text: `finished ${t.title}`,
              project: t.projectName,
            },
          ]
        : [],
    ),
    ...entries.map((e) => ({
      key: `time-${e.slug}`,
      at: e.createdAt,
      person: String(e.member),
      name: e.memberName,
      text: `logged ${fmtHours(e.hours)}${e.description ? ` on ${e.description}` : ""}`,
      project: e.projectName || "Agency overhead",
    })),
  ]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 4);
  return (
    <section className={cn(CARD, "p-5")}>
      <CardHeader title="Latest activity">
        <More to="/activity">All activity</More>
      </CardHeader>
      {events.length ? (
        <ul className="mt-3 space-y-3">
          {events.map((e) => (
            <li key={e.key} className="flex items-start gap-3">
              <UserAvatar id={e.person} name={e.name} className="size-8" />
              <span className="min-w-0 text-sm">
                <span className="line-clamp-2">
                  <b className="font-semibold">{e.name}</b> {e.text}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{e.project}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Finished tasks and logged time show up here.</Empty>
      )}
    </section>
  );
}

function DashboardSkeleton({ title }: { title: string }) {
  return (
    <div aria-busy="true" aria-label="Loading your overview">
      <h1 className="pb-5 text-[1.75rem] font-semibold leading-tight tracking-tight md:text-[2rem]">
        {title}
      </h1>
      <div className="grid gap-4 xl:grid-cols-12">
        <Skeleton className="h-96 rounded-3xl xl:col-span-8" />
        <Skeleton className="h-96 rounded-3xl xl:col-span-4" />
        <Skeleton className="h-80 rounded-3xl xl:col-span-7" />
        <Skeleton className="h-80 rounded-3xl xl:col-span-5" />
      </div>
    </div>
  );
}
