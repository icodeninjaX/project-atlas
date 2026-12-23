"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  CalendarDays,
  CircleCheck,
  Clock3,
  Flag,
  Hourglass,
  ListChecks,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { manilaDateLabel } from "@/lib/dates/dates";
import { getTaskPriorityTone } from "@/lib/tasks/priority";
import {
  daysOverdue,
  formatTaskMinutes,
  manilaTimeLabel,
  type TaskListItem,
} from "@/lib/tasks/task-view";
import { cn } from "@/lib/utils";

function timestamp(value: string) {
  return `${manilaDateLabel(value)} · ${manilaTimeLabel(value)}`;
}

function TimelineEntry({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="relative pb-5 pl-12 last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:top-10 [&:not(:last-child)]:before:bottom-0 [&:not(:last-child)]:before:left-4 [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-border">
      <dt className="text-muted-foreground text-xs font-medium">
        <span className={cn("ring-card absolute top-1 left-0 grid size-8 place-items-center rounded-full ring-4", tone)}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </dt>
      <dd className="mt-0.5 text-sm leading-5 font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  );
}

export function TaskDetailDialog({
  task,
  today,
  scheduledLabel,
}: {
  task: TaskListItem;
  today: string;
  scheduledLabel: string | null;
}) {
  const completed = task.status === "completed";
  const late =
    !completed && task.scheduled_for ? daysOverdue(task.scheduled_for, today) : 0;

  return (
    <Dialog.Root>
      <Dialog.Trigger
        type="button"
        className={cn(
          "hover:text-primary focus-visible:ring-ring block max-w-full rounded-sm text-left text-[0.9375rem] leading-6 font-semibold tracking-[-0.01em] [overflow-wrap:anywhere] hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:outline-none",
          completed && "text-muted-foreground line-through",
        )}
      >
        {task.title}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="motion-safe:animate-analyst-fade fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Dialog.Content className="bg-card text-card-foreground motion-safe:animate-analyst-fade fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl border shadow-2xl outline-none sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:max-h-[85dvh] sm:w-[min(92vw,560px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl">
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 h-44 bg-linear-to-br to-transparent",
              completed ? "from-positive/10" : "from-primary/10",
            )}
          />
          <div className="relative flex shrink-0 items-center justify-between px-5 pt-3 sm:px-7 sm:pt-5">
            <div className={cn(
              "flex items-center gap-2 text-[0.6875rem] font-bold tracking-[0.14em] uppercase",
              completed ? "text-positive" : "text-primary",
            )}>
              <ListChecks className="size-4" aria-hidden="true" />
              Task overview
            </div>
            <Dialog.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close task overview"
                className="text-muted-foreground -mr-2 size-11 rounded-full"
              >
                <X className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <div
            tabIndex={0}
            className="relative overflow-y-auto overscroll-contain px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-7"
          >
            <Dialog.Title className="text-2xl leading-tight font-semibold tracking-[-0.03em] text-balance [overflow-wrap:anywhere] sm:text-3xl">
              {task.title}
            </Dialog.Title>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold capitalize">
              <span className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
                completed ? "bg-positive/10 text-positive" : "bg-primary/10 text-primary",
              )}>
                {completed ? (
                  <CircleCheck className="size-3.5" aria-hidden="true" />
                ) : (
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                )}
                {task.status.replaceAll("_", " ")}
              </span>
              <span className={cn("inline-flex items-center gap-1.5", getTaskPriorityTone(task.priority).text)}>
                <Flag className="size-3.5" aria-hidden="true" />
                {task.priority} priority
              </span>
              {late > 0 && (
                <span className="text-destructive normal-case">
                  {late} {late === 1 ? "day" : "days"} overdue
                </span>
              )}
            </div>
            <Dialog.Description className="text-muted-foreground mt-5 text-[0.9375rem] leading-6 whitespace-pre-wrap [overflow-wrap:anywhere]">
              {task.description?.trim() ? task.description : "No description added."}
            </Dialog.Description>
            <dl className="mt-6 border-t pt-6">
              <TimelineEntry
                icon={CalendarDays}
                label="Schedule"
                value={scheduledLabel ?? "Unscheduled"}
                tone={late > 0 ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}
              />
              {task.due_at && (
                <TimelineEntry
                  icon={Clock3}
                  label="Deadline"
                  value={timestamp(task.due_at)}
                  tone="bg-muted text-muted-foreground"
                />
              )}
              {completed && task.completed_at && (
                <TimelineEntry
                  icon={CircleCheck}
                  label="Completed"
                  value={timestamp(task.completed_at)}
                  tone="bg-positive/10 text-positive"
                />
              )}
            </dl>
            <dl className="bg-muted/50 mt-6 grid grid-cols-2 divide-x rounded-2xl py-4 text-xs font-medium">
              <div className="px-4 sm:px-5">
                <dt className="text-muted-foreground flex items-center gap-1.5">
                  <Hourglass className="text-primary size-3.5" aria-hidden="true" />
                  Estimate
                </dt>
                <dd className="mt-1.5 font-mono text-base font-semibold tracking-tight sm:text-lg">
                  {task.estimated_minutes ? formatTaskMinutes(task.estimated_minutes) : "Not set"}
                </dd>
              </div>
              <div className="px-4 sm:px-5">
                <dt className="text-muted-foreground flex items-center gap-1.5">
                  <Zap className="text-primary size-3.5" aria-hidden="true" />
                  Energy
                </dt>
                <dd className="mt-1.5 text-base font-semibold tracking-tight capitalize sm:text-lg">
                  {task.energy_required}
                </dd>
              </div>
            </dl>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
