import { ArrowUpRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { SensitiveValue } from "@/components/privacy/privacy-provider";
import { cn } from "@/lib/utils";
import styles from "./today.module.css";

export type SituationItem = {
  label: string;
  value: string;
  detail: string | readonly { label: string; value: number }[];
  href: Route;
  spanRows?: boolean;
  nextAction?:
    | {
        company: string;
        action: string | null;
        dueLabel: string;
        dueAt: string;
      }
    | "none"
    | "unavailable";
  urgent?: boolean;
  /**
   * A small progress ring (0–1) in the corner. It is decoration: the value
   * or detail must say the same thing in words.
   */
  meter?: number;
};

function clampShare(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** A small progress ring; decoration, since the detail carries the figure. */
function MeterRing({ value }: { value: number }) {
  const share = clampShare(value);

  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="size-9 shrink-0 -rotate-90"
    >
      <circle
        cx="18"
        cy="18"
        r={RING_RADIUS}
        fill="none"
        strokeWidth="3.5"
        className="stroke-primary/15"
      />
      {share > 0 ? (
        <circle
          cx="18"
          cy="18"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * (1 - share)}
          className={cn(styles.draw, "stroke-primary")}
          style={{ "--ring-from": RING_CIRCUMFERENCE } as CSSProperties}
        />
      ) : null}
    </svg>
  );
}

export function SituationStrip({ items }: { items: SituationItem[] }) {
  return (
    <section
      aria-labelledby="situation-title"
      className="@container mt-8 sm:mt-10"
    >
      <div className="mb-3.5 flex items-baseline justify-between gap-4">
        <h2
          id="situation-title"
          className="text-base font-semibold tracking-[-0.01em]"
        >
          Situation
        </h2>
        <p className="text-muted-foreground hidden text-xs sm:block">
          Career, tasks and goals
        </p>
      </div>
      {/* Use two columns only when there is room for readable cards. */}
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:gap-3 @[17rem]:grid-cols-2">
        {items.map((item) => {
          const layout = item.spanRows
            ? "@[17rem]:row-span-2 @[17rem]:justify-center"
            : undefined;

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "group bg-card/90 focus-visible:ring-ring relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl p-3.5 shadow-[0_1px_2px_rgb(7_10_15/0.04)] transition-[box-shadow,transform] focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none min-[360px]:p-4 sm:p-5 @[17rem]:min-h-24",
                layout,
                item.urgent ? "ring-destructive/30 ring-1" : styles.edge,
              )}
            >
              <span className="flex min-w-0 items-start justify-between gap-2">
                <span className="text-muted-foreground min-w-0 text-xs leading-4 font-medium break-words">
                  {item.label}
                </span>
                {item.meter != null ? (
                  <MeterRing value={item.meter} />
                ) : (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="text-muted-foreground group-hover:text-primary size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none max-sm:hidden"
                  />
                )}
              </span>
              <span
                className={cn(
                  "mt-1.5 flex min-w-0 items-start gap-1.5 font-mono text-[1.0625rem] leading-6 font-semibold tracking-[-0.02em] [overflow-wrap:anywhere] break-words min-[390px]:text-lg sm:text-xl sm:leading-7",
                  item.urgent && "text-destructive",
                )}
              >
                {item.urgent ? (
                  <span
                    aria-hidden="true"
                    className="bg-destructive mt-[0.5625rem] size-1.5 shrink-0 rounded-full sm:mt-[0.6875rem]"
                  />
                ) : null}
                <span className="min-w-0">{item.value}</span>
              </span>
              {typeof item.detail === "string" ? (
                <span className="text-muted-foreground mt-1 block text-xs leading-5 break-words">
                  {item.detail}
                </span>
              ) : (
                <dl className="border-border/70 mt-3 grid gap-1.5 border-t pt-2.5 text-xs leading-4">
                  {item.detail.map(({ label, value }) => (
                    <div
                      key={label}
                      className="flex min-w-0 items-baseline justify-between gap-2"
                    >
                      <dt className="text-muted-foreground min-w-0 [overflow-wrap:anywhere]">
                        {label}
                      </dt>
                      <dd className="text-foreground shrink-0 font-semibold tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {item.nextAction ? (
                <div className="border-border/70 mt-3 grid min-w-0 gap-1 border-t pt-2.5 text-xs leading-4">
                  <p className="text-muted-foreground font-medium">
                    Next follow-up
                  </p>
                  {typeof item.nextAction === "string" ? (
                    <p className="text-muted-foreground">
                      {item.nextAction === "none"
                        ? "None scheduled"
                        : "Couldn’t load follow-up"}
                    </p>
                  ) : (
                    <SensitiveValue className="block min-w-0">
                      <span className="text-foreground line-clamp-2 block font-semibold [overflow-wrap:anywhere]">
                        {item.nextAction.company}
                      </span>
                      {item.nextAction.action ? (
                        <span className="text-muted-foreground block truncate">
                          {item.nextAction.action}
                        </span>
                      ) : null}
                      <time
                        dateTime={item.nextAction.dueAt}
                        className="text-muted-foreground block"
                      >
                        {item.nextAction.dueLabel}
                      </time>
                    </SensitiveValue>
                  )}
                </div>
              ) : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
