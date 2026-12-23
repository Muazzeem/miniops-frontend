import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/miniops/core";
import {
  ProjectProgressEdit,
  ProjectStatusEdit,
  TaskDueDate,
  TaskPriority,
  TaskStatus,
} from "@/components/miniops/inline-edit";
import { formatDisplayDate, fromIso, thisWeek, toIso } from "@/components/miniops/date-time";
import { UserAvatar } from "@/components/miniops/header";
import type { Project } from "@/data/mock";
import { fmtHours } from "@/lib/hours";
import { cn } from "@/lib/utils";
import { ErrorState } from "./projects";
import { useMiniOps, type Member, type TaskItem, type TimeItem } from "./store";

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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
    activeWorkspace,
    profile,
    live,
    can,
  } = useMiniOps();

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
  if ([projectsState, tasksState, teamState, timeState].some((s) => s.loading))
    return <DashboardSkeleton title={title} />;

  const today = toIso(new Date());
  // A task split into sub-tasks is counted through its sub-tasks, not twice.
  const tasks = taskList.filter((t) => !t.subtasks.length);
  const open = tasks.filter((t) => t.status !== "Done");
  const overdue = open.filter((t) => t.isOverdue);

  const showProjects = !live || can("projects");
  const showTasks = !live || can("tasks");
  const cards = projects
    .filter((p) => p.status !== "Cancelled")
    .map((p) => projectCard(p, tasks, today))
    .sort(
      (a, b) =>
        RANK.indexOf(a.state) - RANK.indexOf(b.state) || a.sortDate.localeCompare(b.sortDate),
    );
  const running = cards.filter((c) => c.state !== "Finished");
  const behind = running.filter((c) => c.state === "Behind").length;

  const week = thisWeek();
  const weekEntries = timeList.filter((e) => e.date >= week.from && e.date <= week.to);
  const summary = [
    showProjects && running.length
      ? `${plural(running.length, "project")} running${behind ? `, ${behind} behind` : ", all on track"}.`
      : "",
    showTasks && overdue.length ? `${plural(overdue.length, "task")} past the due date.` : "",
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="text-4xl font-extrabold leading-none tracking-tight md:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {summary.join(" ") || "Nothing is late today."}
          </p>
        </div>
        <Button asChild size="lg" className="text-base">
          <Link to="/tasks">
            <Plus strokeWidth={3} /> New task
          </Link>
        </Button>
      </header>

      {showProjects && <ProjectBoard cards={cards} members={members} />}

      <div className="grid gap-4 xl:grid-cols-12">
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

const DAY = 86_400_000;
const RANK = ["Behind", "On track", "Not started", "Paused", "Finished"] as const;
type ProjectState = (typeof RANK)[number];
const TILE: Record<ProjectState, string> = {
  Behind: "bg-tile-late",
  "On track": "bg-tile-good",
  "Not started": "bg-tile-plan",
  Paused: "bg-tile-idle",
  Finished: "bg-tile-done",
};
type ProjectCard = {
  project: Project;
  state: ProjectState;
  percent: number;
  /** How much of the planned time has passed, when both dates are set. */
  elapsed: number | null;
  done: number;
  total: number;
  late: number;
  timing: string;
  sortDate: string;
};

/** Progress set by hand wins; otherwise it is the share of finished tasks. */
function projectCard(project: Project, tasks: TaskItem[], today: string): ProjectCard {
  const own = tasks.filter((t) => t.project === project.id);
  const done = own.filter((t) => t.status === "Done").length;
  const late = own.filter((t) => t.isOverdue && t.status !== "Done").length;
  const finished = project.status === "Completed";
  const percent = finished
    ? 100
    : project.progress || (own.length ? Math.round((done / own.length) * 100) : 0);
  const now = Date.parse(today);
  const start = project.startDate ? Date.parse(project.startDate) : null;
  const end = project.endDate ? Date.parse(project.endDate) : null;
  const elapsed =
    start !== null && end !== null && end > start
      ? Math.round(Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100)))
      : null;
  const daysLeft = end === null ? null : Math.round((end - now) / DAY);
  const isBehind =
    (daysLeft !== null && daysLeft < 0) ||
    (elapsed !== null && elapsed - percent > 15) ||
    // At least a quarter of the open tasks are late.
    (late > 0 && late * 4 >= own.length - done);
  const state: ProjectState = finished
    ? "Finished"
    : project.status === "On Hold"
      ? "Paused"
      : project.status === "Planning" || (!percent && !late)
        ? "Not started"
        : isBehind
          ? "Behind"
          : "On track";
  const timing = finished
    ? "Finished"
    : daysLeft === null
      ? "No end date"
      : daysLeft < 0
        ? `${plural(-daysLeft, "day")} over`
        : daysLeft === 0
          ? "Ends today"
          : `${plural(daysLeft, "day")} left`;
  return {
    project,
    state,
    percent,
    elapsed: finished ? null : elapsed,
    done,
    total: own.length,
    late,
    timing,
    sortDate: project.endDate ?? "9999",
  };
}

const MAX_CARDS = 6;

/** Every project at a glance: one summary tile that filters, then a card per project. */
function ProjectBoard({ cards, members }: { cards: ProjectCard[]; members: Member[] }) {
  const [filter, setFilter] = useState<ProjectState | null>(null);
  const running = cards.filter((c) => c.state !== "Finished");
  const average = running.length
    ? Math.round(sum(running.map((c) => c.percent)) / running.length)
    : 0;
  const counts = RANK.map((state) => ({
    state,
    count: cards.filter((c) => c.state === state).length,
  })).filter((c) => c.count);
  // The filtered state can empty out when a status is changed.
  const active = counts.some((c) => c.state === filter) ? filter : null;
  const matching = active ? cards.filter((c) => c.state === active) : cards;
  const shown = matching.slice(0, MAX_CARDS);

  return (
    <section aria-label="Projects" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-col rounded-3xl bg-lead p-6 text-white md:col-span-2 xl:col-span-1 xl:row-span-2">
        <h2 className="text-xl font-bold">All projects</h2>
        <p className="mt-4 text-7xl font-extrabold leading-none tracking-tighter xl:mt-auto xl:text-8xl">
          {average}
          <span className="text-4xl xl:text-5xl">%</span>
        </p>
        <p className="mt-2 text-base text-lead-muted">
          {running.length
            ? `Average progress of ${plural(running.length, "running project")}`
            : "No running projects"}
        </p>
        {cards.some((c) => c.elapsed !== null) && (
          <p className="mt-1 text-sm text-lead-muted">The violet line on a card marks today.</p>
        )}
        {counts.length > 0 && (
          <div
            role="group"
            aria-label="Filter projects"
            className="mt-6 flex flex-wrap gap-2 xl:grid xl:gap-1.5"
          >
            {counts.map(({ state, count }) => (
              <button
                key={state}
                type="button"
                aria-pressed={active === state}
                onClick={() => setFilter(active === state ? null : state)}
                className={cn(
                  "flex h-11 items-center gap-2.5 rounded-2xl px-3.5 text-base font-semibold outline-white! transition-colors",
                  active === state ? "bg-white text-foreground" : "bg-white/12 hover:bg-white/20",
                )}
              >
                <span className={cn("size-3 rounded-full", TILE[state])} />
                {state}
                <span className="ml-auto pl-1">{count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {shown.map((card) => (
        <ProjectTile key={card.project.id} card={card} members={members} />
      ))}
      {matching.length > MAX_CARDS ? (
        <Link
          to="/projects"
          className="rounded-full text-center text-base font-semibold text-primary hover:underline md:col-span-2 xl:col-span-4"
        >
          See all {cards.length} projects
        </Link>
      ) : (
        !active &&
        shown.length < MAX_CARDS && (
          <Link
            to="/projects"
            className="grid min-h-32 place-items-center rounded-3xl border-2 border-dashed border-border-strong p-6 text-center text-base font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <span className="flex items-center gap-2">
              <Plus className="size-5" strokeWidth={3} /> Add a project
            </span>
          </Link>
        )
      )}
    </section>
  );
}

function ProjectTile({ card, members }: { card: ProjectCard; members: Member[] }) {
  const { project: p, state, percent, elapsed, done, total, late, timing } = card;
  const people = members.filter((m) => p.team?.includes(m.id));
  return (
    <article
      className={cn(
        "relative flex min-w-0 flex-col rounded-3xl p-5 transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none",
        TILE[state],
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{state}</span>
        <span className="relative z-10 flex">
          <ProjectStatusEdit project={p} className="bg-white text-foreground" />
        </span>
      </div>
      <h3 className="mt-3 line-clamp-2 text-xl font-bold leading-tight">
        <Link
          to="/projects/$projectSlug"
          params={{ projectSlug: p.id }}
          className="after:absolute after:inset-0 after:rounded-3xl"
        >
          {p.name}
        </Link>
      </h3>
      {p.client && <p className="truncate text-sm text-foreground/75">{p.client}</p>}

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <span className="relative z-10 flex">
          <ProjectProgressEdit project={p} shown={percent}>
            <span className="text-5xl font-extrabold leading-none tracking-tighter">
              {percent}
              <span className="text-2xl">%</span>
            </span>
          </ProjectProgressEdit>
        </span>
        <span className="flex gap-1 pb-0.5">
          {people.slice(0, 3).map((m) => (
            <span key={m.id} title={m.name}>
              <UserAvatar
                id={String(m.id)}
                name={m.name}
                className="size-8 bg-white text-xs text-foreground"
              />
            </span>
          ))}
          {people.length > 3 && (
            <span className="grid size-8 place-items-center rounded-full bg-foreground text-xs font-semibold text-white">
              +{people.length - 3}
            </span>
          )}
        </span>
      </div>
      <div className="relative mt-3 h-3.5 rounded-full bg-white/70">
        <span
          className={cn("block h-full rounded-full bg-foreground", percent > 0 && "min-w-3.5")}
          style={{ width: `${percent}%` }}
        />
        {elapsed !== null && (
          <span
            title={`${elapsed}% of the planned time has passed`}
            className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-primary ring-2 ring-white"
            style={{ left: `${elapsed}%` }}
          />
        )}
      </div>
      <div className="mt-2.5 flex justify-between gap-3 text-sm font-medium">
        <span className="truncate">
          {total ? `${done} of ${total} done` : "No tasks yet"}
          {late > 0 && `, ${late} late`}
        </span>
        <span className="shrink-0">{timing}</span>
      </div>
    </article>
  );
}

const CARD = "min-w-0 rounded-3xl bg-card";

function CardHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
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
    <section className={cn(CARD, "h-full p-6")}>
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
              <span className="flex shrink-0 sm:w-24 max-sm:order-1 max-sm:ml-12">
                <TaskPriority task={t} />
              </span>
              <span className="flex shrink-0 max-sm:order-1 sm:w-32">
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
    <section className={cn(CARD, "p-6")}>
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
                      m.weeklyCapacity > 0 &&
                        total > m.weeklyCapacity &&
                        "font-semibold text-destructive",
                    )}
                  >
                    {fmtHours(total)}
                    {m.weeklyCapacity > 0 && ` of ${m.weeklyCapacity}h`}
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
    <section className={cn(CARD, "p-6")}>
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
      <h1 className="pb-6 pt-2 text-4xl font-extrabold leading-none tracking-tight md:text-5xl">
        {title}
      </h1>
      <div className="grid gap-4 xl:grid-cols-12">
        <Skeleton className="h-96 rounded-3xl xl:col-span-3" />
        <Skeleton className="h-96 rounded-3xl xl:col-span-9" />
        <Skeleton className="h-80 rounded-3xl xl:col-span-7" />
        <Skeleton className="h-80 rounded-3xl xl:col-span-5" />
      </div>
    </div>
  );
}
