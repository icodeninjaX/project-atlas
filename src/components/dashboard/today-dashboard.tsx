import { TodayLayout } from "./today-layout";
import { CircleDollarSign, Moon, Plus, Sun, Sunrise } from "lucide-react";
import Link from "next/link";
import {
  DaylineCommand,
  type DashboardDaylineItem,
} from "@/components/dashboard/dayline-command";
import { NextBestActions } from "@/components/dashboard/next-best-actions";
import {
  FinancialOverview,
  type FinancialSnapshot,
  type RecentTransaction,
} from "@/components/dashboard/financial-overview";
import { GratitudeCard } from "@/components/dashboard/gratitude-card";
import {
  SituationStrip,
  type SituationItem,
} from "@/components/dashboard/situation-strip";
import { WeekPosition } from "@/components/dashboard/week-position";
import { PageHeading } from "@/components/shared/page-heading";
import { PageShell } from "@/components/shared/page-shell";
import { SignalsPanel } from "@/components/signals/signals-panel";
import { Button } from "@/components/ui/button";
import { monthPace } from "@/lib/budgets/plan";
import {
  manilaDayLabel,
  manilaDayPart,
  manilaIsoDate,
  manilaMonthName,
  manilaWeekdayIndex,
} from "@/lib/dashboard/today";
import type { WisdomQuote } from "@/lib/gratitude/gratitude-reflections";
import type { NextBestAction } from "@/lib/next-best-action/engine";
import type { Signal } from "@/lib/signals/engine";
import { formatTaskMinutes } from "@/lib/tasks/task-view";

export type DashboardData = {
  financial: FinancialSnapshot;
  tasks: {
    today: number;
    overdue: number;
    completed_today: number;
    remaining_minutes: number;
  };
  career: {
    active: number;
    follow_up: number;
    interviews: number;
    offers: number;
    submitted_month: number;
  };
  goals: Array<{
    id: string;
    title: string;
    progress_percent: number;
    area: string;
  }>;
  review_complete: boolean;
  priorities: Array<{
    id: string;
    kind: string;
    title: string;
    reason: string;
    href: string;
  }>;
};

export type TodayDayline = {
  items: DashboardDaylineItem[];
  plannedMinutes?: number;
  capacityMinutes?: number;
  energyLevel?: string;
};

const greetings = {
  morning: { text: "Good morning", icon: Sunrise },
  afternoon: { text: "Good afternoon", icon: Sun },
  evening: { text: "Good evening", icon: Moon },
} as const;

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function situationItems(dashboard: DashboardData): SituationItem[] {
  const { career, tasks, goals } = dashboard;
  const leadGoal = goals[0];

  return [
    {
      label: "Career",
      value:
        career.follow_up > 0
          ? plural(career.follow_up, "overdue follow-up")
          : "No overdue follow-ups",
      detail: [
        { label: "Active applications", value: career.active },
        { label: "Interviewing", value: career.interviews },
        { label: "Applied this month", value: career.submitted_month },
      ],
      href: "/career",
      spanRows: true,
      urgent: career.follow_up > 0,
    },
    {
      label: "Tasks",
      value: `${tasks.overdue} overdue`,
      // Not `completed_today`: the snapshot counts it from UTC midnight.
      detail:
        tasks.remaining_minutes > 0
          ? `${tasks.today} due today · ${formatTaskMinutes(tasks.remaining_minutes, { compact: true })}`
          : `${tasks.today} due today`,
      href: "/tasks?view=overdue",
      urgent: tasks.overdue > 0,
    },
    {
      label: "Goals",
      value: `${goals.length} active`,
      detail: leadGoal
        ? `${leadGoal.title} · ${Math.round(leadGoal.progress_percent)}%`
        : "Define an outcome",
      href: "/goals",
      meter: leadGoal ? leadGoal.progress_percent / 100 : undefined,
    },
  ];
}

/** The Today page body, from data the page has already loaded. */
export function TodayDashboard({
  now,
  dashboard,
  recentTransactions,
  dayline,
  nextBestActions,
  signals,
  wisdomQuote,
}: {
  now: Date;
  dashboard: DashboardData;
  recentTransactions: readonly RecentTransaction[] | null;
  dayline: TodayDayline;
  nextBestActions: NextBestAction[];
  signals: Signal[] | null;
  wisdomQuote: WisdomQuote;
}) {
  const daylineItems = dayline.items;
  const greeting = greetings[manilaDayPart(now)];
  const today = manilaIsoDate(now);

  return (
    <PageShell>
      <TodayLayout
        heading={
          <PageHeading
            eyebrow={greeting.text}
            meta={manilaDayLabel(now)}
            title={
              daylineItems.length ? "Your day, mapped." : "Your route is clear."
            }
            description={
              daylineItems.length
                ? "One clear move now. The rest of your system stays within reach."
                : "Add what matters and ATLAS will surface the next useful move."
            }
            actions={
              <>
                <Button asChild variant="secondary">
                  <Link href="/money/transactions?create=true">
                    <CircleDollarSign aria-hidden="true" className="size-4" />
                    Record expense
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/tasks?create=true">
                    <Plus aria-hidden="true" className="size-4" />
                    Add task
                  </Link>
                </Button>
              </>
            }
          />
        }
        dayline={
          <DaylineCommand
            items={daylineItems}
            plannedMinutes={dayline.plannedMinutes}
            capacityMinutes={dayline.capacityMinutes}
            energyLevel={dayline.energyLevel}
            now={now}
          />
        }
        actions={<NextBestActions actions={nextBestActions} />}
        situation={<SituationStrip items={situationItems(dashboard)} />}
        finances={
          <FinancialOverview
            financial={dashboard.financial}
            recentTransactions={recentTransactions}
            monthName={manilaMonthName(now)}
            pace={monthPace(today.slice(0, 7), today)}
          />
        }
        signals={<SignalsPanel signals={signals} />}
        gratitude={
          <GratitudeCard
            initialQuote={wisdomQuote}
            compact
            className="rounded-2xl"
          />
        }
        week={
          <WeekPosition
            dayIndex={manilaWeekdayIndex(now)}
            reviewComplete={dashboard.review_complete}
          />
        }
        signalCount={signals?.length}
        balance={dashboard.financial.total_balance_centavos}
        spent={dashboard.financial.expense_month_centavos}
        plan={dayline}
      />
    </PageShell>
  );
}
