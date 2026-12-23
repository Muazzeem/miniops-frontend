import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/miniops/core";
import { TaskDueDate, TaskPriority, TaskStatus } from "@/components/miniops/inline-edit";
import { formatDisplayDate, fromIso, thisWeek, toIso } from "@/components/miniops/date-time";
import { UserAvatar } from "@/components/miniops/header";
import { DUE_LABELS, matchesDue, type DueFilter } from "@/lib/due-filter";
import { fmtHours } from "@/lib/hours";
import { plural } from "@/lib/plural";
import { cn } from "@/lib/utils";
import {
  leafTasks,
  projectCard,
  ProjectTile,
  STATE_RANK,
  type ProjectCard,
  type ProjectState,
} from "./project-tile";
import { ErrorState, ProjectFormDialog } from "./projects";
import { TaskFormDialog } from "./tasks";
import { useMiniOps, type Member, type TaskItem, type TimeItem } from "./store";

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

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
  const tasks = leafTasks(taskList);
  const open = tasks.filter((t) => t.status !== "Done");
  const overdue = open.filter((t) => t.isOverdue);

  const showProjects = !live || can("projects");
  const showTasks = !live || can("tasks");
  const cards = projects
    .filter((p) => p.status !== "Cancelled")
    .map((p) => projectCard(p, tasks, today))
    .sort(
      (a, b) =>
        STATE_RANK.indexOf(a.state) - STATE_RANK.indexOf(b.state) ||
        a.sortDate.localeCompare(b.sortDate),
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
        <div className="flex flex-wrap gap-2">
          {can("projects", "edit") && (
            <ProjectFormDialog>
              <Button size="lg" variant="outline" className="text-base">
                <Plus strokeWidth={3} /> New project
              </Button>
            </ProjectFormDialog>
          )}
          {can("tasks", "edit") && (
            <TaskFormDialog>
              <Button size="lg" className="text-base">
                <Plus strokeWidth={3} /> New task
              </Button>
            </TaskFormDialog>
          )}
        </div>
      </header>

      {showProjects && (
        <ProjectBoard cards={cards} members={members} canAdd={can("projects", "edit")} />
      )}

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

const MAX_CARDS = 6;

/** Every project at a glance: one summary tile that filters, then a card per project. */
function ProjectBoard({
  cards,
  members,
  canAdd,
}: {
  cards: ProjectCard[];
  members: Member[];
  canAdd: boolean;
}) {
  const [filter, setFilter] = useState<ProjectState | null>(null);
  const running = cards.filter((c) => c.state !== "Finished");
  const average = running.length
    ? Math.round(sum(running.map((c) => c.percent)) / running.length)
    : 0;
  const counts = STATE_RANK.map((state) => ({
    state,
    count: cards.filter((c) => c.state === state).length,
  })).filter((c) => c.count);
  // The filtered state can empty out when a status is changed.
  const active = counts.some((c) => c.state === filter) ? filter : null;
  const matching = active ? cards.filter((c) => c.state === active) : cards;
  const shown = matching.slice(0, MAX_CARDS);

  return (
    <section aria-label="Projects" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-col rounded-3xl bg-primary-soft p-6 md:col-span-2 xl:col-span-1 xl:row-span-2">
        <h2 className="text-xl font-bold">All projects</h2>
        <p className="mt-4 text-7xl figure leading-none xl:mt-auto xl:text-8xl">
          {average}
          <span className="text-4xl xl:text-5xl">%</span>
        </p>
        <p className="mt-2 text-base text-muted-foreground">
          {running.length
            ? `Average progress of ${plural(running.length, "running project")}`
            : "No running projects"}
        </p>
        {cards.some((c) => c.elapsed !== null) && (
          <p className="mt-1 text-sm text-muted-foreground">
            The upright line on a card marks today.
          </p>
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
                  "flex h-11 items-center gap-2.5 rounded-2xl px-3.5 text-base font-semibold transition-colors",
                  active === state ? "bg-foreground text-background" : "bg-card hover:bg-card/60",
                )}
              >
                {state}
                <span
                  className={cn(
                    "ml-auto pl-1",
                    state === "Behind" && active !== state && "text-destructive",
                  )}
                >
                  {count}
                </span>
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
        canAdd &&
        !active &&
        shown.length < MAX_CARDS && (
          <ProjectFormDialog>
            <button
              type="button"
              className="grid min-h-32 cursor-pointer place-items-center rounded-3xl border-2 border-dashed border-border-strong p-6 text-center text-base font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <span className="flex items-center gap-2">
                <Plus className="size-5" strokeWidth={3} /> Add a project
              </span>
            </button>
          </ProjectFormDialog>
        )
      )}
    </section>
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

const WORK_FILTERS: DueFilter[] = ["all", "overdue", "today", "week", "none"];

/** Open tasks; status, priority and due date change in place. */
function WorkList({ tasks, today }: { tasks: TaskItem[]; today: string }) {
  const [filter, setFilter] = useState<DueFilter>("all");
  // Late tasks first, then by due date; tasks without a date come last.
  const sorted = [...tasks].sort((a, b) =>
    (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
  );
  const rows = sorted.filter((t) => matchesDue(t, filter, today)).slice(0, 8);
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
                ? "bg-foreground text-background"
                : "bg-secondary text-secondary-foreground hover:bg-muted",
            )}
          >
            {f === "all" ? "Next up" : DUE_LABELS[f]}{" "}
            <span className="opacity-70">
              {tasks.filter((t) => matchesDue(t, f, today)).length}
            </span>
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
        <Empty>{filter === "all" ? "No open tasks." : "Nothing here."}</Empty>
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
  if (hours < 3) return "bg-primary/15 text-foreground";
  if (hours < 6) return "bg-primary/40 text-foreground";
  if (hours <= 9) return "bg-primary text-primary-foreground";
  return "bg-foreground text-background";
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
