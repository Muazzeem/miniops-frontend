import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { UserAvatar } from "@/components/miniops/header";
import { ProjectProgressEdit, ProjectStatusEdit } from "@/components/miniops/inline-edit";
import type { Project } from "@/data/mock";
import { plural } from "@/lib/plural";
import { cn } from "@/lib/utils";
import type { Member, TaskItem } from "./store";

const DAY = 86_400_000;
/** Order on a page: what needs attention first. */
export const STATE_RANK = ["Behind", "On track", "Not started", "Paused", "Finished"] as const;
export type ProjectState = (typeof STATE_RANK)[number];
export type ProjectCard = {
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

/** A task split into sub-tasks is counted through its sub-tasks, not twice. */
export const leafTasks = (tasks: TaskItem[]) => tasks.filter((t) => !t.subtasks.length);

/** Progress set by hand wins; otherwise it is the share of finished tasks. */
export function projectCard(project: Project, tasks: TaskItem[], today: string): ProjectCard {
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

const STATE_TONE: Record<ProjectState, { text: string; bar: string }> = {
  Behind: { text: "text-destructive", bar: "bg-[#ee8a7c]" },
  "On track": { text: "text-primary-dark", bar: "bg-primary" },
  "Not started": { text: "text-muted-foreground", bar: "bg-border-strong" },
  Paused: { text: "text-muted-foreground", bar: "bg-border-strong" },
  Finished: { text: "text-positive", bar: "bg-[#58b98a]" },
};

/** How a project is doing, in words and in the colour of its progress bar. */
export function StateLabel({ state, className }: { state: ProjectState; className?: string }) {
  return <span className={cn("font-semibold", STATE_TONE[state].text, className)}>{state}</span>;
}

/** Progress as a filled bar, with an upright line at today when the dates are known. */
export function ProjectProgressBar({
  state,
  percent,
  elapsed,
  className,
}: {
  state: ProjectState;
  percent: number;
  elapsed: number | null;
  className?: string;
}) {
  return (
    <div className={cn("relative h-3.5 rounded-full bg-muted", className)}>
      <span
        className={cn(
          "block h-full rounded-full",
          STATE_TONE[state].bar,
          percent > 0 && "min-w-3.5",
        )}
        style={{ width: `${percent}%` }}
      />
      {elapsed !== null && (
        <span
          title={`${elapsed}% of the planned time has passed`}
          className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-foreground ring-2 ring-card"
          style={{ left: `${elapsed}%` }}
        />
      )}
    </div>
  );
}

/** A project card. Status and progress change in place; `children` adds page-specific details. */
export function ProjectTile({
  card,
  members,
  children,
}: {
  card: ProjectCard;
  members: Member[];
  children?: ReactNode;
}) {
  const { project: p, state, percent, elapsed, done, total, late, timing } = card;
  const people = members.filter((m) => p.team?.includes(m.id));
  return (
    <article className="relative flex min-w-0 flex-col rounded-3xl bg-card p-5 transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none">
      <div className="flex items-center justify-between gap-2">
        <StateLabel state={state} className="text-sm" />
        <span className="relative z-10 flex">
          <ProjectStatusEdit project={p} />
        </span>
      </div>
      <h3 className="mt-3 line-clamp-2 text-xl font-semibold leading-tight">
        <Link
          to="/projects/$projectSlug"
          params={{ projectSlug: p.id }}
          className="after:absolute after:inset-0 after:rounded-3xl"
        >
          {p.name}
        </Link>
      </h3>
      {p.client && <p className="truncate text-sm text-muted-foreground">{p.client}</p>}

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <span className="relative z-10 flex">
          <ProjectProgressEdit project={p} shown={percent}>
            <span className="text-5xl figure leading-none">
              {percent}
              <span className="text-2xl">%</span>
            </span>
          </ProjectProgressEdit>
        </span>
        <span className="flex gap-1 pb-0.5">
          {people.slice(0, 3).map((m) => (
            <span key={m.id} title={m.name}>
              <UserAvatar id={String(m.id)} name={m.name} className="size-8 text-xs" />
            </span>
          ))}
          {people.length > 3 && (
            <span className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold">
              +{people.length - 3}
            </span>
          )}
        </span>
      </div>
      <ProjectProgressBar state={state} percent={percent} elapsed={elapsed} className="mt-3" />
      <div className="mt-2.5 flex justify-between gap-3 text-sm font-medium">
        <span className="truncate">
          {total ? `${done} of ${total} done` : "No tasks yet"}
          {late > 0 && <span className="text-destructive">, {late} late</span>}
        </span>
        <span className="shrink-0">{timing}</span>
      </div>
      {children}
    </article>
  );
}
