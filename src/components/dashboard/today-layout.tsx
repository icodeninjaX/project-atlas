"use client";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ChevronRight,
  Route as RouteIcon,
  SlidersHorizontal,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import { MoneyAmount } from "@/components/money/money-amount";
import { Button } from "@/components/ui/button";
import type { TodayDayline } from "./today-dashboard";

const key = "atlas.today.mobile.layout.v1";
const query = "(max-width: 639px)";
function subscribe(update: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener("atlas-layout", update);
  return () => {
    media?.removeEventListener("change", update);
    window.removeEventListener("storage", update);
    window.removeEventListener("atlas-layout", update);
  };
}
function snapshot() {
  if (!window.matchMedia?.(query).matches) return "desktop";
  try {
    return localStorage.getItem(key) === "classic" ? "classic" : "compact";
  } catch {
    return "compact";
  }
}
const server = () => "desktop";
function Fold({
  title,
  children,
  preview,
}: {
  title: string;
  children: ReactNode;
  preview?: ReactNode;
}) {
  return (
    <details className="group/fold bg-card border-border rounded-2xl border">
      <summary className="focus-visible:ring-ring cursor-pointer list-none rounded-2xl p-4 focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-2 font-semibold">
          {title}
          <ChevronRight
            aria-hidden
            className="text-muted-foreground size-4 group-open/fold:rotate-90"
          />
        </span>
        {preview}
      </summary>
      {children}
    </details>
  );
}
function CompactPlan({ plan, full }: { plan: TodayDayline; full: ReactNode }) {
  const [current, ...rest] = plan.items;
  const [expanded, setExpanded] = useState(false);
  const { plannedMinutes: used, capacityMinutes: limit } = plan;
  if (!current) return full;
  return (
    <section className="bg-card border-border rounded-2xl border px-4 pb-3">
      <div className="flex items-center justify-between py-1">
        <h2 className="flex items-center gap-2 font-semibold">
          <RouteIcon aria-hidden className="text-primary size-5" />
          Dayline
        </h2>
        <Button
          variant="ghost"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          {expanded ? "Less" : "Details"}
        </Button>
      </div>
      {expanded ? (
        full
      ) : (
        <>
          {used != null && limit != null && (
            <div className="text-muted-foreground mb-4 text-sm">
              {used} of {limit} min planned{" "}
              {used > limit && (
                <span className="text-destructive"> · Over capacity</span>
              )}
              {limit > 0 && (
                <div className="bg-muted mt-2 h-2 overflow-hidden rounded-full">
                  <div
                    className={
                      used > limit
                        ? "bg-destructive h-full"
                        : "bg-primary h-full"
                    }
                    style={{ width: Math.min(100, (used / limit) * 100) + "%" }}
                  />
                </div>
              )}
            </div>
          )}
          <div className="text-muted-foreground flex items-center gap-3 text-sm">
            <span className="bg-primary-solid text-primary-solid-foreground rounded-md px-2 py-1 text-xs font-semibold">
              NOW
            </span>
            {current.durationMinutes != null &&
              current.durationMinutes + " min"}
          </div>
          <h3 className="mt-2 mb-3 text-xl font-semibold break-words">
            {current.title}
          </h3>
          <Button asChild>
            <Link href={current.href as Route}>
              Open this next <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Button>
          <details className="text-muted-foreground text-sm">
            <summary className="cursor-pointer py-3">
              Why this comes first
            </summary>
            <p className="pb-3 break-words">{current.reason}</p>
          </details>
          {rest.map((item) => (
            <Link
              key={item.kind + ":" + item.id}
              href={item.href as Route}
              className="border-border flex min-h-12 items-center gap-3 border-t py-2 text-sm"
            >
              <span className="text-primary w-11 text-xs font-semibold">
                {item.position}
              </span>
              <span className="min-w-0 flex-1 break-words">{item.title}</span>
              {item.durationMinutes != null && (
                <span className="text-muted-foreground">
                  {item.durationMinutes} min
                </span>
              )}
            </Link>
          ))}
        </>
      )}
    </section>
  );
}
type Props = Record<
  | "heading"
  | "dayline"
  | "actions"
  | "situation"
  | "finances"
  | "signals"
  | "week"
  | "gratitude",
  ReactNode
> & {
  plan: TodayDayline;
  signalCount?: number;
  balance: number;
  spent: number;
};
export function TodayLayout(p: Props) {
  const mode = useSyncExternalStore(subscribe, snapshot, server);
  const [fallback, setFallback] = useState<string>();
  const compact = mode !== "desktop" && (fallback ?? mode) === "compact";
  function toggle() {
    const next = compact ? "classic" : "compact";
    try {
      localStorage.setItem(key, next);
      setFallback(undefined);
      window.dispatchEvent(new Event("atlas-layout"));
    } catch {
      setFallback(next);
    }
  }
  return (
    <>
      {mode !== "desktop" && (
        <div className="mb-2 flex justify-end">
          <Button variant="secondary" onClick={toggle}>
            Switch to {compact ? "Classic" : "Compact"}
          </Button>
        </div>
      )}
      {compact ? (
        <div className="grid min-w-0 grid-cols-1 gap-3 [&_h1+p]:hidden">
          {p.heading}
          <CompactPlan plan={p.plan} full={p.dayline} />
          {p.actions}
          <Fold
            title="Financial position"
            preview={
              <span className="mt-3 grid grid-cols-2 gap-2">
                {[
                  ["Balance", p.balance],
                  ["Spent", p.spent],
                ].map(([label, value]) => (
                  <span key={label} className="min-w-0">
                    <span className="text-muted-foreground block text-xs">
                      {label}
                    </span>
                    <MoneyAmount
                      className="text-lg font-semibold break-all"
                      centavos={Number(value)}
                      quietCentavos
                    />
                  </span>
                ))}
              </span>
            }
          >
            {p.finances}
          </Fold>
          <Fold
            title={
              p.signalCount == null ? "Signals" : "Signals · " + p.signalCount
            }
          >
            {p.signals}
          </Fold>
          <Fold title="Situation">{p.situation}</Fold>
          <Fold title="Week position">{p.week}</Fold>
          <Fold title="Gratitude">{p.gratitude}</Fold>
        </div>
      ) : (
        <>
          {p.heading}
          <div className="mt-6 sm:mt-8">{p.dayline}</div>
          {p.actions}
          {p.situation}
          <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)] xl:gap-6">
            {p.finances}
            {p.signals}
          </div>
          <div className="mt-4 grid gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)] lg:items-stretch xl:gap-6">
            {p.gratitude}
            {p.week}
          </div>
        </>
      )}
    </>
  );
}
