import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StatusPill } from "@/components/ui/status-pill";
import { useMiniOps, type TaskItem } from "@/features/store";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/api";
import { cn } from "@/lib/utils";
import { fromIso, toIso } from "./date-time";

/** Mouse: opens on double-click, so a stray click changes nothing. Touch and keyboard: one press. */
function useQuickOpen() {
  const [open, setOpen] = useState(false);
  return {
    open,
    setOpen,
    trigger: {
      title: "Double-click to change",
      onDoubleClick: () => setOpen(true),
    },
  };
}
const TRIGGER =
  "group/edit inline-flex cursor-pointer items-center gap-0.5 rounded-lg outline-offset-2 transition-shadow hover:ring-2 hover:ring-primary/25 data-[state=open]:ring-2 data-[state=open]:ring-primary pointer-coarse:min-h-11";

/** A pill whose value can be changed in place. */
export function InlineSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  /** What is being changed, for screen readers, e.g. "Status of Fix header". */
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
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
          <StatusPill label={value}>
            {value}
            <ChevronDown className="-mr-1 ml-0.5 size-3 opacity-40 transition-opacity group-hover/edit:opacity-100" />
          </StatusPill>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-40">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(v) => v !== value && onChange(v as T)}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              <StatusPill>{option}</StatusPill>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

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
          onClick={(e) => {
            // `detail` is 0 for a key press; a mouse waits for the second click.
            const pointer = (e.nativeEvent as PointerEvent).pointerType;
            if (e.detail > 0 && pointer === "mouse") e.preventDefault();
          }}
          {...trigger}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-2">
        <Calendar
          mode="single"
          selected={selected}
          {...(selected && { defaultMonth: selected })}
          onSelect={(day) => day && pick(toIso(day))}
        />
        {value && (
          <button
            type="button"
            onClick={() => pick(null)}
            className="h-control w-full rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            Remove due date
          </button>
        )}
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
