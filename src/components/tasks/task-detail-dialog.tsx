"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { CalendarDays, CircleCheck, Clock3, Hourglass, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { manilaDateLabel } from "@/lib/dates/dates";
import { getTaskPriorityBadgeClass } from "@/lib/tasks/priority";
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content className="border-border bg-card text-card-foreground fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl border shadow-2xl outline-none sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:w-[min(92vw,560px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
          <div className="border-border flex shrink-0 items-center justify-between border-b px-5 py-2">
            <span className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">
              Task overview
            </span>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Close task overview">
                <X className="size-4" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <div tabIndex={0} className="space-y-5 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold capitalize">
                <span className={completed ? "text-positive" : "text-primary"}>
                  {task.status.replaceAll("_", " ")}
                </span>
                <span className={cn("rounded-full border px-2 py-0.5", getTaskPriorityBadgeClass(task.priority))}>
                  {task.priority} priority
                </span>
                {late > 0 && (
                  <span className="text-destructive normal-case">
                    {late} {late === 1 ? "day" : "days"} overdue
                  </span>
                )}
              </div>
              <Dialog.Title className="text-xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
                {task.title}
              </Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-sm leading-6 whitespace-pre-wrap [overflow-wrap:anywhere]">
                {task.description?.trim() ? task.description : "No description added."}
              </Dialog.Description>
            </div>
            <dl className="border-border bg-muted/30 grid grid-cols-2 gap-4 rounded-xl border p-4 text-sm font-medium [&_dt]:mb-1 [&_dt]:flex [&_dt]:items-center [&_dt]:gap-1.5 [&_dt]:text-xs [&_dt]:text-muted-foreground [&_svg]:size-3.5">
              <div className="col-span-2">
                <dt><CalendarDays aria-hidden="true" /> Schedule</dt>
                <dd>{scheduledLabel ?? "Unscheduled"}</dd>
              </div>
              {task.due_at && (
                <div className="col-span-2">
                  <dt><Clock3 aria-hidden="true" /> Deadline</dt>
                  <dd>{timestamp(task.due_at)}</dd>
                </div>
              )}
              <div>
                <dt><Hourglass aria-hidden="true" /> Estimate</dt>
                <dd>{task.estimated_minutes ? formatTaskMinutes(task.estimated_minutes) : "Not set"}</dd>
              </div>
              <div>
                <dt><Zap aria-hidden="true" /> Energy</dt>
                <dd className="capitalize">{task.energy_required}</dd>
              </div>
              {completed && task.completed_at && (
                <div className="border-border text-positive col-span-2 border-t pt-3">
                  <dt><CircleCheck aria-hidden="true" /> Completed</dt>
                  <dd>{timestamp(task.completed_at)}</dd>
                </div>
              )}
            </dl>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
