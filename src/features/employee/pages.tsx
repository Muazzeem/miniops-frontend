import { useListState, useResetPageOnFilterChange } from "@/hooks/use-list-state";
import { useMemo, useState, type DragEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Grid2X2,
  LayoutList,
  MoreHorizontal,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Segmented } from "@/components/ui/segmented";
import { StatusPill } from "@/components/ui/status-pill";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TaskItem, TimeItem } from "@/features/store";
import { PAGE_SIZE, Pager } from "@/features/tasks";
import { ProjectFiles } from "@/features/project-files";
import { PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES, type TaskStatus } from "@/lib/api";
import { fmtHours } from "@/lib/hours";
import { STATUS_COLUMN } from "@/lib/status-column";
import { cn } from "@/lib/utils";
import { todayIso, useEmployee, type Activity, type MyProject } from "./store";
import { InlineSelect } from "@/components/miniops/inline-edit";
import { TagList } from "@/components/miniops/tag-input";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Info,
  NoAccess,
  PageHeader,
  PriorityBadge,
  ProgressBar,
  Section,
  StatusBadge,
  SummaryCard,
  formatDate,
  formatDue,
  initialsOf,
  timeAgo,
} from "./ui";

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Monday–Sunday around today, as ISO dates. */
function currentWeek() {
  const now = new Date();
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - ((now.getDay() + 6) % 7),
  );
  return Array.from({ length: 7 }, (_, i) =>
    toIso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)),
  );
}
const sumHours = (entries: TimeItem[]) => entries.reduce((s, e) => s + e.hours, 0);
const isOverdue = (t: TaskItem) => t.status !== "Done" && !!t.dueDate && t.dueDate < todayIso();
/** Open first, then by due date (undated last). */
const byDue = (a: TaskItem, b: TaskItem) =>
  Number(a.status === "Done") - Number(b.status === "Done") ||
  (a.dueDate || "9999").localeCompare(b.dueDate || "9999");

export function HomePage() {
  const {
    me,
    tasks,
    projects,
    timeEntries,
    myActivity,
    teamActivity,
    people,
    openTask,
    setTaskStatus,
    can,
  } = useEmployee();
  const navigate = useNavigate();
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = todayIso();
  const week = currentWeek();
  const open = tasks.filter((t) => t.status !== "Done");
  const attention = open
    .filter((t) => t.dueDate && t.dueDate <= week[6]!)
    .sort(byDue)
    .slice(0, 6);
  const dueToday = open.filter((t) => t.dueDate === today).length;
  const inProgress = open.filter((t) => t.status === "In Progress").length;
  const overdue = open.filter(isOverdue).length;
  const weekEntries = timeEntries.filter((e) => e.date >= week[0]! && e.date <= week[6]!);
  const hours = sumHours(weekEntries);
  const billable = sumHours(weekEntries.filter((e) => e.billable));
  const capacity = people.find((p) => p.isMe)?.weeklyCapacity ?? 40;
  const upcoming = open
    .filter((t) => t.dueDate && t.dueDate > today)
    .sort(byDue)
    .slice(0, 4);
  return (
    <>
      <PageHeader
        title={`${greet}, ${me.displayName}`}
        description={`Here’s what you have on your plate in ${me.workspace}.`}
        actions={
          can.tasks && (
            <Button asChild size="lg" className="text-base">
              <Link to="/employee/tasks">
                Open My Tasks <ChevronRight />
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-4 metric-grid">
        <SummaryCard
          tone="lead"
          label="Tasks due today"
          value={dueToday}
          hint={dueToday ? "Due before end of day" : "Nothing due today"}
          onClick={() => navigate({ to: "/employee/tasks" })}
        />
        <SummaryCard
          label="In progress"
          value={inProgress}
          hint="Currently being worked on"
          onClick={() => navigate({ to: "/employee/tasks" })}
        />
        <SummaryCard
          tone={overdue ? "late" : "plain"}
          label="Overdue"
          value={overdue}
          hint={overdue ? "Needs attention" : "Nothing overdue"}
          onClick={() => navigate({ to: "/employee/tasks" })}
        />
        <SummaryCard
          tone="good"
          label="Hours this week"
          value={fmtHours(hours)}
          hint={`${fmtHours(billable)} billable`}
          onClick={() => navigate({ to: "/employee/time" })}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,.9fr)]">
        <div className="min-w-0 space-y-4">
          <Section
            title="My Tasks"
            caption={
              attention.length
                ? `${attention.length} due this week or overdue`
                : "Nothing due this week"
            }
            action={
              <Link
                to="/employee/tasks"
                className="text-sm font-medium text-muted-foreground hover:text-primary hover:underline"
              >
                View all
              </Link>
            }
          >
            <div className="px-3 pb-3">
              {attention.length ? (
                attention.map((task) => (
                  <div
                    key={task.slug}
                    className="group flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-primary-soft"
                  >
                    <button
                      onClick={() => void setTaskStatus(task.slug, "In Review").catch(() => {})}
                      disabled={!task.canEdit || task.status === "In Review"}
                      className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-input text-transparent transition-colors hover:border-success hover:text-success disabled:opacity-40"
                      aria-label={`Mark ${task.title} as review`}
                    >
                      <Check className="size-3" />
                    </button>
                    <button
                      onClick={() => openTask(task.slug)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-sm font-medium">{task.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {task.projectName || "No project"} ·{" "}
                        <span className={cn(isOverdue(task) && "font-medium text-danger")}>
                          {formatDue(task.dueDate!)}
                          {isOverdue(task) && " · Overdue"}
                        </span>
                      </span>
                    </button>
                    <span className="hidden sm:inline-flex">
                      <PriorityBadge priority={task.priority} />
                    </span>
                    <StatusBadge status={task.status} />
                  </div>
                ))
              ) : (
                <EmptyState
                  title="You’re all caught up"
                  description="No tasks are due this week."
                />
              )}
            </div>
          </Section>
          {can.projects && (
            <Section
              title="My Projects"
              caption="Projects you’re working on"
              action={
                <Link
                  to="/employee/projects"
                  className="text-sm font-medium text-muted-foreground hover:text-primary hover:underline"
                >
                  View all
                </Link>
              }
            >
              {projects.length ? (
                <div className="grid gap-3 px-6 pb-6 pt-1 md:grid-cols-2 min-[1700px]:grid-cols-3">
                  {projects.slice(0, 6).map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={BriefcaseBusiness}
                  title="No projects yet"
                  description="Projects appear here once you have tasks or log time on them."
                />
              )}
            </Section>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <Section
              title="Recent Activity"
              caption="What you’ve done"
              action={
                <Link
                  to="/employee/activity"
                  className="text-sm font-medium text-muted-foreground hover:text-primary hover:underline"
                >
                  See all
                </Link>
              }
            >
              {myActivity.length ? (
                <ActivityList activities={myActivity.slice(0, 4)} />
              ) : (
                <EmptyState
                  title="Nothing yet"
                  description="Your completed tasks and logged time show up here."
                />
              )}
            </Section>
            <Section title="Team Activity" caption="From your coworkers">
              {teamActivity.length ? (
                <div className="pb-2">
                  {teamActivity.slice(0, 5).map((a) => {
                    const person = people.find((p) => p.slug === a.actorSlug);
                    return (
                      <div key={a.id} className="flex gap-3 px-6 py-3">
                        <Avatar initials={initialsOf(a.actorName)} photo={person?.avatarUrl} />
                        <div className="min-w-0">
                          <p className="text-sm">{a.text}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {[a.detail, timeAgo(a.at)].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="Quiet so far"
                  description="Your teammates’ updates appear here."
                />
              )}
            </Section>
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <Section title="Upcoming Deadlines">
            <div className="px-3 pb-3">
              {upcoming.length ? (
                upcoming.map((t) => (
                  <button
                    key={t.slug}
                    onClick={() => openTask(t.slug)}
                    className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-primary-soft"
                  >
                    <span className="grid w-14 shrink-0 place-items-center rounded-2xl bg-tile-plan py-2 text-center">
                      <span className="text-xs font-semibold">
                        {new Date(`${t.dueDate}T12:00:00`).toLocaleDateString("en-US", {
                          month: "short",
                        })}
                      </span>
                      <span className="text-xl font-extrabold leading-none">
                        {Number(t.dueDate!.slice(8))}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {t.projectName || "No project"} · {formatDue(t.dueDate!)}
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <p className="px-3 pb-4 text-sm text-muted-foreground">No upcoming deadlines.</p>
              )}
            </div>
          </Section>
          {can.time && (
            <Section
              title="My Time"
              caption="This week"
              action={
                <Link
                  to="/employee/time"
                  className="text-sm font-medium text-muted-foreground hover:text-primary hover:underline"
                >
                  Open
                </Link>
              }
            >
              <div className="px-6 pb-6">
                <div className="flex items-end justify-between">
                  <p className="text-5xl font-extrabold leading-none tracking-tighter">
                    {fmtHours(hours)}
                  </p>
                  <p className="text-xs text-muted-foreground">of {capacity}h capacity</p>
                </div>
                <WeeklyBars entries={weekEntries} />
                <div className="mt-4 flex gap-5 text-xs">
                  <span>
                    <span className="mr-1.5 inline-block size-2 rounded-sm bg-primary" />
                    Billable <strong>{fmtHours(billable)}</strong>
                  </span>
                  <span>
                    <span className="mr-1.5 inline-block size-2 rounded-sm bg-chart-2" />
                    Non-billable <strong>{fmtHours(hours - billable)}</strong>
                  </span>
                </div>
              </div>
            </Section>
          )}
        </div>
      </div>
    </>
  );
}

export function ProjectsPage() {
  const { projects, can } = useEmployee();
  const [query, setQuery] = useListState("ProjectsPage.query", "");
  const [status, setStatus] = useListState("ProjectsPage.status", "all");
  const [sort, setSort] = useListState("ProjectsPage.sort", "activity");
  const [view, setView] = useListState<"grid" | "list">("ProjectsPage.view", "grid");
  const filtered = useMemo(
    () =>
      projects
        .filter(
          (p) =>
            `${p.name} ${p.client}`.toLowerCase().includes(query.toLowerCase()) &&
            (status === "all" || p.status === status),
        )
        .sort((a, b) =>
          sort === "progress"
            ? b.progress - a.progress
            : sort === "name"
              ? a.name.localeCompare(b.name)
              : (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""),
        ),
    [projects, query, status, sort],
  );
  if (!can.projects) return <NoAccess what="Projects" />;
  return (
    <>
      <PageHeader title="My Projects" description="Projects you have tasks in or log time on." />
      <div className="toolbar">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search projects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {PROJECT_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-44" aria-label="Sort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="activity">Recent activity</SelectItem>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="progress">Progress</SelectItem>
          </SelectContent>
        </Select>
        <Segmented
          label="View"
          iconOnly
          value={view}
          onChange={setView}
          options={[
            { value: "grid", label: "Grid view", icon: <Grid2X2 /> },
            { value: "list", label: "List view", icon: <LayoutList /> },
          ]}
        />
      </div>
      {!filtered.length ? (
        <Section title="Projects">
          <EmptyState
            icon={BriefcaseBusiness}
            title={projects.length ? "No projects match" : "No projects yet"}
            description={
              projects.length
                ? "Try a different search or status."
                : "Projects appear here once you’re assigned tasks or log time on them."
            }
          />
        </Section>
      ) : view === "grid" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <Section title="My projects">
          <div className="desktop-table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>My open tasks</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Next deadline</TableHead>
                  <TableHead>Last activity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link
                        to="/employee/projects/$id"
                        params={{ id: p.id }}
                        className="font-medium hover:text-primary"
                      >
                        {p.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{p.client}</p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell>{p.openTasks}</TableCell>
                    <TableCell className="min-w-36">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={p.progress} />
                        <span>{p.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell>{p.nextDeadline ? formatDue(p.nextDeadline) : "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.lastActivity ? timeAgo(p.lastActivity) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mobile-list divide-y divide-border">
            {filtered.map((p) => (
              <Link
                key={p.id}
                to="/employee/projects/$id"
                params={{ id: p.id }}
                className="block p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium">{p.name}</p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {p.client} · {p.openTasks} open tasks
                </p>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

/** Colour by where the project stands; late when a task of mine is past its date. */
const projectTile = (p: MyProject) =>
  p.status === "Completed"
    ? "bg-tile-done"
    : p.status === "On Hold" || p.status === "Cancelled"
      ? "bg-tile-idle"
      : p.nextDeadline && p.nextDeadline < todayIso()
        ? "bg-tile-late"
        : p.status === "Planning"
          ? "bg-tile-plan"
          : "bg-tile-good";

/** Progress on a coloured tile: a big figure with its bar. */
function TileProgress({ value, large = false }: { value: number; large?: boolean }) {
  return (
    <>
      <p
        className={cn(
          "font-extrabold leading-none tracking-tighter",
          large ? "text-7xl" : "text-5xl",
        )}
      >
        {value}
        <span className={large ? "text-4xl" : "text-2xl"}>%</span>
      </p>
      <div className="mt-3 h-3.5 overflow-hidden rounded-full bg-white/70">
        <div
          className={cn("h-full rounded-full bg-foreground", value > 0 && "min-w-3.5")}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
    </>
  );
}

function ProjectCard({ project }: { project: MyProject }) {
  return (
    <Link
      to="/employee/projects/$id"
      params={{ id: project.id }}
      className={cn(
        "flex min-w-0 flex-col rounded-3xl p-5 transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none",
        projectTile(project),
      )}
    >
      <span className="flex">
        <StatusPill className="bg-white text-foreground">{project.status}</StatusPill>
      </span>
      <h3 className="mt-3 line-clamp-2 text-xl font-bold leading-tight">{project.name}</h3>
      <p className="truncate text-sm text-foreground/75">{project.client}</p>
      <div className="mt-auto pt-5">
        <TileProgress value={project.progress} />
      </div>
      <div className="mt-2.5 flex justify-between gap-3 text-sm font-medium">
        <span>
          {project.openTasks} open task{project.openTasks === 1 ? "" : "s"}
        </span>
        <span className="truncate">
          {project.nextDeadline ? `Next ${formatDue(project.nextDeadline)}` : "No deadline"}
        </span>
      </div>
      {project.lastActivity && (
        <p className="mt-1 text-xs text-foreground/75">
          Last activity {timeAgo(project.lastActivity)}
        </p>
      )}
    </Link>
  );
}

export function ProjectDetailPage({ id }: { id: string }) {
  const {
    projects,
    tasks,
    timeEntries,
    myActivity,
    teamActivity,
    can,
    openTask,
    setTaskStatus,
    logTimeFor,
    setEditingTime,
    setTimeFormOpen,
  } = useEmployee();
  if (!can.projects) return <NoAccess what="Projects" />;
  const project = projects.find((p) => p.id === id);
  if (!project)
    return (
      <Section title="Project">
        <EmptyState
          title="Project not found"
          description="It may have been removed, or you don’t have tasks or time on it."
          action={
            <Button asChild variant="outline">
              <Link to="/employee/projects">Back to My Projects</Link>
            </Button>
          }
        />
      </Section>
    );
  const projectTasks = tasks.filter((t) => t.project === id).sort(byDue);
  const projectTime = timeEntries.filter((e) => e.project === id);
  const activity = [...myActivity, ...teamActivity]
    .filter((a) => a.project === id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const timeline =
    project.startDate || project.endDate
      ? `${project.startDate ? formatDate(project.startDate) : "?"} – ${project.endDate ? formatDate(project.endDate) : "?"}`
      : "Not set";
  return (
    <>
      <div className="mb-6">
        <Link
          to="/employee/projects"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ChevronLeft className="size-4" /> My projects
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="mb-3 flex gap-2">
              <StatusBadge status={project.status} />
              <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold leading-4">
                {project.type}
              </span>
            </div>
            <h1 className="text-4xl font-extrabold leading-none tracking-tight md:text-5xl">
              {project.name}
            </h1>
            <p className="mt-3 text-lg text-muted-foreground">{project.client}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 surface px-5 py-4 text-sm">
            <Info label="My open tasks" value={String(project.openTasks)} />
            <Info label="Timeline" value={timeline} />
          </div>
        </div>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tasks">My Tasks ({projectTasks.length})</TabsTrigger>
          {can.time && (
            <TabsTrigger value="time">My Time ({fmtHours(sumHours(projectTime))})</TabsTrigger>
          )}
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-4 lg:grid-cols-[1.4fr_.8fr]">
            <Section title="Project overview">
              <div className="px-6 pb-6">
                <p className="field-label">Description</p>
                <p className="mt-2 whitespace-pre-line text-base">
                  {project.description || "No description yet."}
                </p>
              </div>
            </Section>
            <div className="space-y-4">
              <section
                aria-label="Progress"
                className={cn("rounded-3xl p-6", projectTile(project))}
              >
                <h2 className="mb-5 text-xl font-bold tracking-tight">Progress</h2>
                <TileProgress value={project.progress} large />
                <p className="mt-3 text-base font-medium">
                  My next deadline:{" "}
                  {project.nextDeadline ? formatDue(project.nextDeadline) : "None"}
                </p>
              </section>
              <Section title="Upcoming deadlines">
                {projectTasks.filter((t) => t.status !== "Done" && t.dueDate).length ? (
                  <div className="divide-y divide-border">
                    {projectTasks
                      .filter((t) => t.status !== "Done" && t.dueDate)
                      .slice(0, 3)
                      .map((t) => (
                        <button
                          key={t.slug}
                          onClick={() => openTask(t.slug)}
                          className="w-full px-6 py-4 text-left hover:bg-accent"
                        >
                          <p className="text-sm font-medium">{t.title}</p>
                          <p
                            className={cn(
                              "mt-1 text-xs text-muted-foreground",
                              isOverdue(t) && "text-danger",
                            )}
                          >
                            {formatDue(t.dueDate!)}
                            {isOverdue(t) && " · Overdue"}
                          </p>
                        </button>
                      ))}
                  </div>
                ) : (
                  <p className="p-4 text-sm px-6 text-muted-foreground">Nothing coming up.</p>
                )}
              </Section>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="tasks">
          {projectTasks.length ? (
            <TaskTable tasks={projectTasks} onOpen={openTask} onStatus={setTaskStatus} />
          ) : (
            <Section title="My tasks">
              <EmptyState
                title="No tasks for you here"
                description="Tasks assigned to you in this project appear here."
              />
            </Section>
          )}
        </TabsContent>
        <TabsContent value="time">
          <Section
            title="My time on this project"
            caption={`${fmtHours(sumHours(projectTime))} logged`}
            action={
              can.logTime ? (
                <Button size="sm" onClick={() => logTimeFor(project.id)}>
                  <Plus />
                  Log Time
                </Button>
              ) : undefined
            }
          >
            {projectTime.length ? (
              <div className="px-3 pb-3">
                {projectTime.map((e) => (
                  <button
                    key={e.slug}
                    onClick={() => {
                      if (!e.canEdit) return;
                      setEditingTime(e);
                      setTimeFormOpen(true);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-primary-soft"
                  >
                    <span className="w-14 text-xs text-muted-foreground">{formatDate(e.date)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {e.description || e.taskTitle || "General work"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {e.billable ? "Billable" : "Non-billable"}
                      </span>
                    </span>
                    <strong className="text-sm">{fmtHours(e.hours)}</strong>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Clock3}
                title="No time logged yet"
                description="Time you log on this project appears here."
              />
            )}
          </Section>
        </TabsContent>
        <TabsContent value="resources">
          {/* Same files and links as the employer view; the API only returns what this member may see. */}
          <ProjectFiles project={project.id} />
        </TabsContent>
        <TabsContent value="team">
          <Section title="Project team" caption="People with tasks or time on this project">
            {project.team.length ? (
              <div className="divide-y divide-border">
                {project.team.map((m) => (
                  <div key={m.slug} className="flex items-center gap-3 px-6 py-4">
                    <Avatar initials={initialsOf(m.name)} photo={m.avatarUrl} />
                    <div>
                      <p className="text-sm font-medium">
                        {m.name}
                        {m.isMe && (
                          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{m.title || m.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="No team yet"
                description="People appear here as they pick up work."
              />
            )}
          </Section>
        </TabsContent>
        <TabsContent value="activity">
          <Section title="Project activity">
            {activity.length ? (
              <ActivityList activities={activity} />
            ) : (
              <EmptyState
                title="No activity yet"
                description="Updates on this project appear here."
              />
            )}
          </Section>
        </TabsContent>
      </Tabs>
    </>
  );
}

const RANGES = ["today", "week", "month", "all", "overdue"] as const;

export function TasksPage() {
  const { tasks, projects, can, openTask, editTask, setTaskStatus } = useEmployee();
  const [view, setView] = useListState<"list" | "board" | "calendar">("TasksPage.view", "list");
  const [range, setRange] = useListState<(typeof RANGES)[number]>("TasksPage.range", "week");
  const [project, setProject] = useListState("TasksPage.project", "all");
  const [status, setStatus] = useListState("TasksPage.status", "all");
  const [priority, setPriority] = useListState("TasksPage.priority", "all");
  const [query, setQuery] = useListState("TasksPage.query", "");
  const [page, setPage] = useListState("TasksPage.page", 1);
  // New filters start from the first page.
  useResetPageOnFilterChange([range, project, status, priority, query], setPage);
  if (!can.tasks) return <NoAccess what="Tasks" />;
  const today = todayIso();
  const week = currentWeek();
  const month = today.slice(0, 7);
  const filtered = tasks
    .filter((t) => {
      const due = t.dueDate ?? "";
      const inRange =
        range === "all" ||
        (range === "today" && due === today) ||
        (range === "week" && due >= week[0]! && due <= week[6]!) ||
        (range === "month" && due.startsWith(month)) ||
        (range === "overdue" && isOverdue(t));
      return (
        inRange &&
        (project === "all" || (project === "none" ? !t.project : t.project === project)) &&
        (status === "all" || t.status === status) &&
        (priority === "all" || t.priority === priority) &&
        t.title.toLowerCase().includes(query.toLowerCase())
      );
    })
    .sort(byDue);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  return (
    <>
      <PageHeader
        title="My Tasks"
        description="Tasks assigned to you, and ones you created for yourself."
        actions={
          can.createTasks ? (
            <Button onClick={() => editTask(null)}>
              <Plus />
              New Task
            </Button>
          ) : undefined
        }
      />
      <div className="mb-3 flex flex-wrap justify-between gap-2">
        <Segmented
          label="Due"
          value={range}
          onChange={setRange}
          options={RANGES.map((v) => ({
            value: v,
            label:
              v === "week"
                ? "This week"
                : v === "month"
                  ? "This month"
                  : v.charAt(0).toUpperCase() + v.slice(1),
          }))}
        />
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "list", label: "List", icon: <LayoutList /> },
            { value: "board", label: "Board", icon: <Grid2X2 /> },
            { value: "calendar", label: "Calendar", icon: <CalendarDays /> },
          ]}
        />
      </div>
      <div className="toolbar">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <FilterSelect
          value={project}
          setValue={setProject}
          placeholder="All projects"
          options={[
            ...projects.map((p) => ({ value: p.id, label: p.name })),
            { value: "none", label: "No project" },
          ]}
        />
        <FilterSelect
          value={status}
          setValue={setStatus}
          placeholder="All"
          options={TASK_STATUSES.map((v) => ({ value: v, label: v }))}
        />
        <FilterSelect
          value={priority}
          setValue={setPriority}
          placeholder="All priorities"
          options={TASK_PRIORITIES.map((v) => ({ value: v, label: v }))}
        />
      </div>
      {!filtered.length ? (
        <Section title="Tasks">
          <EmptyState
            title={tasks.length ? "No tasks match" : "You’re all caught up"}
            description={
              tasks.length
                ? "Try a different range or filter."
                : "No tasks are assigned to you yet."
            }
          />
        </Section>
      ) : view === "list" ? (
        <>
          <TaskTable
            tasks={pageRows}
            total={filtered.length}
            onOpen={openTask}
            onStatus={setTaskStatus}
          />
          <Pager
            page={currentPage}
            pageCount={pageCount}
            total={filtered.length}
            onChange={setPage}
          />
        </>
      ) : view === "board" ? (
        <TaskBoard tasks={filtered} onOpen={openTask} onStatus={setTaskStatus} />
      ) : (
        <TaskCalendar tasks={filtered} onOpen={openTask} />
      )}
    </>
  );
}

function FilterSelect({
  value,
  setValue,
  placeholder,
  options,
}: {
  value: string;
  setValue: (v: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={setValue}>
      <SelectTrigger className="w-auto min-w-32 max-w-48" aria-label={placeholder}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type StatusFn = (slug: string, s: TaskStatus) => Promise<void>;

function TaskTable({
  tasks,
  total = tasks.length,
  onOpen,
  onStatus,
}: {
  tasks: TaskItem[];
  /** All matching tasks, when `tasks` is one page of them. */
  total?: number;
  onOpen: (slug: string) => void;
  onStatus: StatusFn;
}) {
  const change = (slug: string, s: TaskStatus) => void onStatus(slug, s).catch(() => {});
  return (
    <Section title={`${total} task${total === 1 ? "" : "s"}`}>
      <div className="desktop-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10"></TableHead>
              <TableHead>Task</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.map((t) => (
              <TableRow key={t.slug}>
                <TableCell>
                  <button
                    // Employees send work for review; a reviewed or done task can be reopened.
                    onClick={() =>
                      change(
                        t.slug,
                        t.status === "Done" || t.status === "In Review" ? "To Do" : "In Review",
                      )
                    }
                    disabled={!t.canEdit}
                    className={cn(
                      "grid size-5 place-items-center rounded-full border disabled:opacity-40",
                      t.status === "Done"
                        ? "border-success bg-success text-success-foreground"
                        : t.status === "In Review"
                          ? "border-info bg-info text-white"
                          : "border-border",
                    )}
                    aria-label={
                      t.status === "Done" || t.status === "In Review"
                        ? `Reopen ${t.title}`
                        : `Mark ${t.title} as review`
                    }
                  >
                    {(t.status === "Done" || t.status === "In Review") && (
                      <Check className="size-3" />
                    )}
                  </button>
                </TableCell>
                <TableCell>
                  <button
                    onClick={() => onOpen(t.slug)}
                    className={cn(
                      "text-left font-semibold hover:text-primary",
                      t.status === "Done" && "text-muted-foreground line-through",
                    )}
                  >
                    {t.title}
                  </button>
                  <TagList tags={t.tags} className="mt-1" />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {t.projectName || "No project"}
                </TableCell>
                <TableCell>
                  <PriorityBadge priority={t.priority} />
                </TableCell>
                <TableCell className={cn(isOverdue(t) && "font-medium text-danger")}>
                  {t.dueDate ? formatDue(t.dueDate) : "—"}
                  {isOverdue(t) && " · Overdue"}
                </TableCell>
                <TableCell>
                  {t.canEdit ? (
                    <InlineSelect
                      label={`Status of ${t.title}`}
                      value={t.status}
                      options={TASK_STATUSES}
                      onChange={(s) => change(t.slug, s)}
                    />
                  ) : (
                    <StatusBadge status={t.status} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mobile-list divide-y divide-border">
        {tasks.map((t) => (
          <button key={t.slug} onClick={() => onOpen(t.slug)} className="w-full p-4 text-left">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium">{t.title}</p>
              <PriorityBadge priority={t.priority} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t.projectName || "No project"}</p>
            <TagList tags={t.tags} className="mt-2" />
            <div className="mt-3 flex items-center justify-between">
              <span className={cn("text-xs text-muted-foreground", isOverdue(t) && "text-danger")}>
                {t.dueDate ? formatDue(t.dueDate) : "No due date"}
              </span>
              <StatusBadge status={t.status} />
            </div>
          </button>
        ))}
      </div>
    </Section>
  );
}

function TaskBoard({
  tasks,
  onOpen,
  onStatus,
}: {
  tasks: TaskItem[];
  onOpen: (slug: string) => void;
  onStatus: StatusFn;
}) {
  const [over, setOver] = useState<TaskStatus | null>(null);
  const drop = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const slug = e.dataTransfer.getData("task-slug");
    const task = tasks.find((t) => t.slug === slug);
    if (task && task.status !== status) void onStatus(slug, status).catch(() => {});
    setOver(null);
  };
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {TASK_STATUSES.map((status) => (
        <section
          key={status}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(status);
          }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => drop(e, status)}
          className={cn(
            "min-h-64 min-w-0 rounded-3xl p-3 transition-shadow",
            STATUS_COLUMN[status],
            over === status && "ring-4 ring-primary/50",
          )}
        >
          <div className="mb-3 flex items-center justify-between px-2 pt-1">
            <h2 className="text-lg font-bold">{status}</h2>
            <span className="text-3xl font-extrabold leading-none tracking-tight">
              {tasks.filter((t) => t.status === status).length}
            </span>
          </div>
          <div className="space-y-2">
            {tasks
              .filter((t) => t.status === status)
              .map((t) => (
                <button
                  key={t.slug}
                  draggable={t.canEdit}
                  onDragStart={(e) => e.dataTransfer.setData("task-slug", t.slug)}
                  onClick={() => onOpen(t.slug)}
                  className={cn(
                    "w-full rounded-2xl bg-card p-4 text-left",
                    t.canEdit && "cursor-grab active:cursor-grabbing",
                  )}
                >
                  <div className="flex justify-between gap-2">
                    <PriorityBadge priority={t.priority} />
                    <span
                      className={cn("text-xs text-muted-foreground", isOverdue(t) && "text-danger")}
                    >
                      {t.dueDate ? formatDue(t.dueDate) : ""}
                    </span>
                  </div>
                  <p className="mt-3 text-base font-semibold leading-snug">{t.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.projectName || "No project"}
                  </p>
                  <TagList tags={t.tags} className="mt-2" />
                </button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TaskCalendar({ tasks, onOpen }: { tasks: TaskItem[]; onOpen: (slug: string) => void }) {
  const [month, setMonth] = useListState("TaskCalendar.month", () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = todayIso();
  const lead = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((lead + daysInMonth) / 7) * 7;
  const days = Array.from({ length: cells }, (_, i) => {
    const d = new Date(month.getFullYear(), month.getMonth(), i - lead + 1);
    return { iso: toIso(d), day: d.getDate(), inMonth: d.getMonth() === month.getMonth() };
  });
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  return (
    <Section
      title={month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
      action={
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={() => shift(-1)} aria-label="Previous month">
            <ChevronLeft />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const d = new Date();
              setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
            }}
          >
            Today
          </Button>
          <Button size="icon" variant="ghost" onClick={() => shift(1)} aria-label="Next month">
            <ChevronRight />
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-7 gap-1.5 px-4 text-sm font-medium text-muted-foreground md:px-6">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="px-2 pb-1.5">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5 px-4 pb-6 md:px-6">
        {days.map(({ iso, day, inMonth }) => {
          const due = tasks.filter((t) => t.dueDate === iso);
          return (
            <div
              key={iso}
              className={cn(
                "min-h-28 min-w-0 rounded-2xl bg-surface-subtle p-1.5",
                iso === today && "bg-primary-soft",
                !inMonth && "bg-transparent text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-7 place-items-center text-sm font-semibold",
                  iso === today && "rounded-full bg-primary text-primary-foreground",
                )}
              >
                {day}
              </span>
              <div className="mt-1 space-y-1">
                {due.map((t) => (
                  <button
                    key={t.slug}
                    onClick={() => onOpen(t.slug)}
                    title={t.title}
                    className={cn(
                      "block w-full truncate rounded-lg px-2 py-1 text-left text-xs font-semibold",
                      t.status === "Done"
                        ? "bg-tile-good line-through"
                        : isOverdue(t) || t.priority === "Urgent" || t.priority === "High"
                          ? "bg-tile-late"
                          : "bg-tile-plan",
                    )}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

export function TimePage() {
  const { timeEntries, people, can, logTimeFor, setEditingTime, setTimeFormOpen, deleteTime } =
    useEmployee();
  const [deleteSlug, setDeleteSlug] = useState<string | null>(null);
  const [scope, setScope] = useListState<"week" | "all">("TimePage.scope", "week");
  if (!can.time) return <NoAccess what="Time" />;
  const week = currentWeek();
  const weekEntries = timeEntries.filter((e) => e.date >= week[0]! && e.date <= week[6]!);
  const shown = (scope === "week" ? weekEntries : timeEntries)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const total = sumHours(weekEntries);
  const billable = sumHours(weekEntries.filter((e) => e.billable));
  const capacity = people.find((p) => p.isMe)?.weeklyCapacity ?? 40;
  const edit = (e: TimeItem) => {
    setEditingTime(e);
    setTimeFormOpen(true);
  };
  return (
    <>
      <PageHeader
        title="My Time"
        description="Track the time you spend on your work."
        actions={
          can.logTime ? (
            <Button onClick={() => logTimeFor()}>
              <Plus />
              Log Time
            </Button>
          ) : undefined
        }
      />
      <div className="mb-4 metric-grid">
        <SummaryCard
          tone="lead"
          label="Hours this week"
          value={fmtHours(total)}
          hint={`of ${capacity}h capacity`}
        />
        <SummaryCard tone="good" label="Billable hours" value={fmtHours(billable)} />
        <SummaryCard label="Non-billable" value={fmtHours(total - billable)} />
        <SummaryCard
          label="Utilization"
          value={`${capacity ? Math.round((billable / capacity) * 100) : 0}%`}
          hint="billable share of capacity"
        />
      </div>
      <div className="mb-4">
        <Section title="This week" caption="Billable and non-billable hours per day">
          <div className="px-6 pb-6">
            <WeeklyBars entries={weekEntries} large />
          </div>
        </Section>
      </div>
      <Section
        title="Time log"
        caption={scope === "week" ? "Your entries this week" : "All your entries"}
        action={
          <Segmented
            label="Entries"
            className="bg-secondary"
            value={scope}
            onChange={setScope}
            options={[
              { value: "week", label: "This week" },
              { value: "all", label: "All" },
            ]}
          />
        }
      >
        {!shown.length ? (
          <EmptyState
            icon={Clock3}
            title="No time logged yet"
            description="Start tracking your work to keep your week up to date."
          />
        ) : (
          <>
            <div className="desktop-table">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Task</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((e) => (
                    <TableRow key={e.slug}>
                      <TableCell className="whitespace-nowrap">{formatDate(e.date)}</TableCell>
                      <TableCell className="font-medium">
                        {e.projectName || "Agency overhead"}
                      </TableCell>
                      <TableCell>{e.taskTitle || "General work"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {e.description || "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-semibold">
                        {fmtHours(e.hours)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
                            e.billable
                              ? "bg-positive-soft text-positive"
                              : "bg-secondary text-muted-foreground",
                          )}
                        >
                          {e.billable ? "Billable" : "Non-billable"}
                        </span>
                      </TableCell>
                      <TableCell>
                        {e.canEdit && (
                          <EntryMenu
                            entry={e}
                            edit={() => edit(e)}
                            remove={() => setDeleteSlug(e.slug)}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="mobile-list divide-y divide-border">
              {shown.map((e) => (
                <div key={e.slug} className="p-4">
                  <div className="flex justify-between">
                    <p className="text-sm font-medium">{e.projectName || "Agency overhead"}</p>
                    {e.canEdit && (
                      <EntryMenu
                        entry={e}
                        edit={() => edit(e)}
                        remove={() => setDeleteSlug(e.slug)}
                      />
                    )}
                  </div>
                  <p className="mt-1 text-sm">{e.description || e.taskTitle || "General work"}</p>
                  <div className="mt-3 flex justify-between text-xs text-muted-foreground">
                    <span>
                      {formatDate(e.date)} · {e.billable ? "Billable" : "Non-billable"}
                    </span>
                    <strong className="text-foreground">{fmtHours(e.hours)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Section>
      <ConfirmDialog
        open={!!deleteSlug}
        onOpenChange={(open) => !open && setDeleteSlug(null)}
        title="Delete this time entry?"
        description="This permanently removes the entry. It can't be undone."
        confirmLabel="Delete entry"
        onConfirm={() => {
          if (deleteSlug) void deleteTime(deleteSlug).catch(() => {});
          setDeleteSlug(null);
        }}
      />
    </>
  );
}

function EntryMenu({
  entry,
  edit,
  remove,
}: {
  entry: TimeItem;
  edit: () => void;
  remove: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Actions for ${entry.description || "time entry"}`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={edit}>
          <Pencil />
          Edit entry
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={remove} className="text-danger">
          <Trash2 />
          Delete entry
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Mon–Fri bars for the current week (weekend days appear only if logged). */
export function WeeklyBars({ entries, large = false }: { entries: TimeItem[]; large?: boolean }) {
  const week = currentWeek();
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const days = week
    .map((date, i) => ({ date, day: labels[i]! }))
    .filter((d, i) => i < 5 || entries.some((e) => e.date === d.date));
  const today = todayIso();
  return (
    <div className={cn("flex items-end justify-between gap-3", large ? "h-44" : "mt-6 h-24")}>
      {days.map(({ date, day }) => {
        const daily = entries.filter((entry) => entry.date === date);
        const billable = sumHours(daily.filter((entry) => entry.billable));
        const nonBillable = sumHours(daily.filter((entry) => !entry.billable));
        const total = billable + nonBillable;
        const height = large
          ? Math.max(8, (Math.min(total, 10) / 8) * 110)
          : Math.max(6, (Math.min(total, 10) / 8) * 60);
        return (
          <div key={date} className="flex h-full flex-1 flex-col justify-end">
            <p className="mb-2 text-center text-xs font-medium text-muted-foreground">
              {total ? fmtHours(total) : "—"}
            </p>
            <div
              className="mx-auto flex w-full max-w-10 flex-col justify-end overflow-hidden rounded-xl bg-secondary"
              style={{ height }}
            >
              {nonBillable > 0 && (
                <div className="bg-chart-2" style={{ height: `${(nonBillable / total) * 100}%` }} />
              )}
              {billable > 0 && (
                <div className="bg-primary" style={{ height: `${(billable / total) * 100}%` }} />
              )}
            </div>
            <p
              className={cn(
                "mt-2 text-center text-xs text-muted-foreground",
                date === today && "font-semibold text-foreground",
              )}
            >
              {day}
            </p>
          </div>
        );
      })}
    </div>
  );
}

const ACTIVITY_ICON = {
  task: CheckCircle2,
  time: Clock3,
  project: BriefcaseBusiness,
  expense: Receipt,
  team: UserRound,
} as const;

export function ActivityList({ activities }: { activities: Activity[] }) {
  const { openTask } = useEmployee();
  return (
    <div className="divide-y divide-border">
      {activities.map((a) => {
        const Icon = ACTIVITY_ICON[a.kind];
        return (
          <button
            key={a.id}
            onClick={() => a.taskSlug && openTask(a.taskSlug)}
            className={cn(
              "flex w-full gap-3 px-6 py-3.5 text-left",
              a.taskSlug && "hover:bg-primary-soft",
            )}
          >
            <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl bg-secondary text-muted-foreground">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">{a.text}</p>
              {a.detail && (
                <p className="mt-1 truncate text-xs text-muted-foreground">{a.detail}</p>
              )}
            </div>
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">{timeAgo(a.at)}</span>
          </button>
        );
      })}
    </div>
  );
}
