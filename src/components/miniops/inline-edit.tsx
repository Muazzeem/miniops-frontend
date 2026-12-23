import { useState, type ReactNode } from "react";
import { RadioItem } from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StatusGlyph, StatusPill, statusTone } from "@/components/ui/status-pill";
import { useMiniOps, type TaskItem } from "@/features/store";
import type { Project } from "@/data/mock";
import { PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES, type ProjectStatus } from "@/lib/api";
import { cn } from "@/lib/utils";
import { fromIso, toIso } from "./date-time";

/** Mouse: opens on double-click, so a stray click changes nothing. Touch and keyboard: one press. */
function useQuickOpen() {
  const [open, setOpen] = useState(false);
  return {
    open,
    setOpen,
    trigger: { title: "Double-click to change", onDoubleClick: () => setOpen(true) },
  };
}
/** Popover buttons open on click, so a mouse click is held back until the second one. */
const waitForSecondClick = (e: React.MouseEvent) => {
  // `detail` is 0 for a key press.
  if (e.detail > 0 && (e.nativeEvent as PointerEvent).pointerType === "mouse") e.preventDefault();
};
const TRIGGER =
  "inline-flex cursor-pointer items-center rounded-full outline-offset-2 transition-[box-shadow,scale] duration-150 hover:ring-4 hover:ring-primary/15 active:scale-95 data-[state=open]:ring-4 data-[state=open]:ring-primary/30 motion-reduce:transition-none pointer-coarse:min-h-11";
const PANEL = "rounded-3xl border-0 p-2 shadow-modal";

/** A pill whose value can be changed in place. */
export function InlineSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  /** What is being changed, for screen readers, e.g. "Status of Fix header". */
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  className?: string | undefined;
}) {
  const { open, setOpen, trigger } = useQuickOpen();
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${value}`}
          className={TRIGGER}
          onPointerDown={(e) => e.pointerType === "mouse" && e.preventDefault()}
          {...trigger}
        >
          <StatusPill {...(className && { className })}>{value}</StatusPill>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className={cn(PANEL, "w-56")}>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(v) => v !== value && onChange(v as T)}
          className="grid gap-0.5"
        >
          {options.map((option) => (
            <RadioItem
              key={option}
              value={option}
              className="flex h-11 cursor-pointer select-none items-center gap-3 rounded-2xl pl-1.5 pr-3 text-base font-semibold outline-none data-[highlighted]:bg-secondary"
            >
              <span className={cn("grid size-8 place-items-center rounded-xl", statusTone(option))}>
                <StatusGlyph label={option} />
              </span>
              {option}
              {option === value && (
                <Check className="ml-auto size-5 text-primary" strokeWidth={3} />
              )}
            </RadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const QUICK =
  "h-9 flex-1 whitespace-nowrap rounded-full bg-secondary px-3 text-sm font-semibold transition-colors hover:bg-primary hover:text-primary-foreground";
const QUICK_DAYS = [
  ["Today", 0],
  ["Tomorrow", 1],
  ["Next week", 7],
] as const;
const inDays = (days: number) => {
  const now = new Date();
  return toIso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
};

/** A date whose value can be changed in place. */
function InlineDate({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  children: ReactNode;
}) {
  const { open, setOpen, trigger } = useQuickOpen();
  const pick = (next: string | null) => {
    setOpen(false);
    if (next !== value) onChange(next);
  };
  const selected = fromIso(value ?? undefined);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(TRIGGER, "-mx-1.5 px-1.5 py-0.5")}
          onClick={waitForSecondClick}
          {...trigger}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className={cn(PANEL, "w-auto p-3")}>
        <div className="flex gap-1.5">
          {QUICK_DAYS.map(([name, days]) => (
            <button key={name} type="button" onClick={() => pick(inDays(days))} className={QUICK}>
              {name}
            </button>
          ))}
          {value && (
            <button type="button" onClick={() => pick(null)} className={QUICK}>
              None
            </button>
          )}
        </div>
        <Calendar
          mode="single"
          className="mx-auto mt-1 bg-transparent p-1 [--cell-size:2.5rem]"
          selected={selected}
          {...(selected && { defaultMonth: selected })}
          onSelect={(day) => day && pick(toIso(day))}
        />
      </PopoverContent>
    </Popover>
  );
}

function useTaskEdit() {
  const { patchTask } = useMiniOps();
  return async (task: TaskItem, change: Parameters<typeof patchTask>[1], message: string) => {
    const undo = {
      ...("status" in change && { status: task.status }),
      ...("priority" in change && { priority: task.priority }),
      ...("dueDate" in change && { dueDate: task.dueDate }),
    };
    const failed = (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Couldn't update the task.");
    try {
      await patchTask(task.slug, change);
      toast.success(message, {
        description: task.title,
        action: { label: "Undo", onClick: () => void patchTask(task.slug, undo).catch(failed) },
      });
    } catch (e) {
      failed(e);
    }
  };
}

/** Status pill; editable unless the task is read-only or takes its status from sub-tasks. */
export function TaskStatus({ task }: { task: TaskItem }) {
  const edit = useTaskEdit();
  if (!task.canEdit || task.subtasks.length) return <StatusPill>{task.status}</StatusPill>;
  return (
    <InlineSelect
      label={`Status of ${task.title}`}
      value={task.status}
      options={TASK_STATUSES}
      onChange={(status) => void edit(task, { status }, `Marked as ${status}`)}
    />
  );
}

export function TaskPriority({ task }: { task: TaskItem }) {
  const edit = useTaskEdit();
  if (!task.canEdit) return <StatusPill>{task.priority}</StatusPill>;
  return (
    <InlineSelect
      label={`Priority of ${task.title}`}
      value={task.priority}
      options={TASK_PRIORITIES}
      onChange={(priority) => void edit(task, { priority }, `Priority set to ${priority}`)}
    />
  );
}

/** Wraps the shown due date and lets it be changed. */
export function TaskDueDate({ task, children }: { task: TaskItem; children: ReactNode }) {
  const edit = useTaskEdit();
  if (!task.canEdit) return children;
  return (
    <InlineDate
      label={`Due date of ${task.title}`}
      value={task.dueDate}
      onChange={(dueDate) =>
        void edit(task, { dueDate }, dueDate ? "Due date changed" : "Due date removed")
      }
    >
      {children}
    </InlineDate>
  );
}

function useProjectEdit() {
  const { patchProject } = useMiniOps();
  return async (project: Project, change: Parameters<typeof patchProject>[1], message: string) => {
    const undo = {
      ...("status" in change && { status: project.status as ProjectStatus }),
      ...("progress" in change && { progress: project.progress }),
    };
    const failed = (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Couldn't update the project.");
    try {
      await patchProject(project.id, change);
      toast.success(message, {
        description: project.name,
        action: { label: "Undo", onClick: () => void patchProject(project.id, undo).catch(failed) },
      });
    } catch (e) {
      failed(e);
    }
  };
}

export function ProjectStatusEdit({
  project,
  className,
}: {
  project: Project;
  className?: string;
}) {
  const { can } = useMiniOps();
  const edit = useProjectEdit();
  if (!can("projects", "edit"))
    return <StatusPill {...(className && { className })}>{project.status}</StatusPill>;
  return (
    <InlineSelect
      label={`Status of ${project.name}`}
      value={project.status as ProjectStatus}
      options={PROJECT_STATUSES}
      onChange={(status) => void edit(project, { status }, `Project is now ${status}`)}
      className={className}
    />
  );
}

/** Wraps the shown percentage and lets it be set by hand. */
export function ProjectProgressEdit({
  project,
  shown,
  children,
}: {
  project: Project;
  /** The percentage on screen, which may come from finished tasks. */
  shown: number;
  children: ReactNode;
}) {
  const { can } = useMiniOps();
  const edit = useProjectEdit();
  const { open, setOpen, trigger } = useQuickOpen();
  const [draft, setDraft] = useState(shown);
  if (!can("projects", "edit")) return children;
  const save = (progress: number, message: string) => {
    setOpen(false);
    if (progress !== project.progress) void edit(project, { progress }, message);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setDraft(shown);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Progress of ${project.name}: ${shown}%`}
          className={cn(TRIGGER, "-mx-2 rounded-2xl px-2")}
          onClick={waitForSecondClick}
          {...trigger}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className={cn(PANEL, "w-72 p-5")}>
        <div className="flex items-center justify-between">
          <span className="text-4xl figure">{draft}%</span>
          <button
            type="button"
            onClick={() => save(draft, `Progress set to ${draft}%`)}
            className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-dark"
          >
            Save
          </button>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={draft}
          aria-label="Progress"
          onChange={(e) => setDraft(Number(e.target.value))}
          className="mt-4 h-8 w-full cursor-pointer accent-primary"
        />
        {project.progress > 0 && (
          <button
            type="button"
            onClick={() => save(0, "Progress now follows finished tasks")}
            className="mt-2 text-sm font-medium text-primary hover:underline"
          >
            Count finished tasks instead
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
