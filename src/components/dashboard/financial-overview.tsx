import {
  ArrowRight,
  ChartPie,
  Landmark,
  ReceiptText,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  DashboardCardHeading,
  dashboardCardClass,
  dashboardTileClass,
} from "@/components/dashboard/dashboard-card";
import { FlowAmount, MoneyAmount } from "@/components/money/money-amount";
import { SensitiveValue } from "@/components/privacy/privacy-provider";
import type { MonthPace } from "@/lib/budgets/plan";
import { budgetUsage, paydayLabel } from "@/lib/dashboard/today";
import { formatCalendarDate } from "@/lib/dates/dates";
import type { Tables } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import styles from "./today.module.css";

export type FinancialSnapshot = {
  total_balance_centavos: number;
  income_month_centavos: number;
  expense_month_centavos: number;
  remaining_budget_centavos: number | null;
  debt_remaining_centavos: number;
  next_financial_deadline: string | null;
  days_until_payday: number | null;
};

function Bar({
  share,
  className,
  marker,
}: {
  share: number;
  className: string;
  /** Where an even pace would be, 0–1. */
  marker?: number;
}) {
  return (
    <span aria-hidden="true" className="relative block">
      <span className="bg-muted block h-2 overflow-hidden rounded-full">
        <span
          className={cn(styles.fill, "block h-full rounded-full", className)}
          style={{ width: `${Math.min(Math.max(share, 0), 1) * 100}%` }}
        />
      </span>
      {marker != null ? (
        <span
          className="bg-foreground ring-card absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full ring-2"
          style={{ left: `${Math.min(Math.max(marker, 0), 1) * 100}%` }}
        />
      ) : null}
    </span>
  );
}

export type RecentTransaction = Pick<
  Tables<"transactions">,
  | "id"
  | "transaction_type"
  | "amount_centavos"
  | "transaction_date"
  | "merchant_or_source"
>;

function RecentTransactions({
  transactions,
}: {
  transactions: readonly RecentTransaction[] | null;
}) {
  return (
    <section
      aria-labelledby="recent-transactions-title"
      className={cn(
        dashboardTileClass,
        "flex flex-col @[16rem]:col-start-2 @[16rem]:row-span-2 @[16rem]:row-start-1",
      )}
    >
      <h3
        id="recent-transactions-title"
        className="flex min-w-0 items-start gap-2 text-xs leading-4 font-semibold [overflow-wrap:anywhere]"
      >
        <ReceiptText
          aria-hidden="true"
          className="text-primary size-3.5 shrink-0"
        />
        Recent transactions
      </h3>
      {transactions?.length ? (
        <ul className="divide-border mt-2 divide-y">
          {transactions.map((transaction) => {
            const income = transaction.transaction_type === "income";
            const merchant = transaction.merchant_or_source?.trim();

            return (
              <li key={transaction.id} className="min-w-0 py-2">
                <p className="text-xs leading-4 font-medium [overflow-wrap:anywhere]">
                  {merchant ? (
                    <SensitiveValue>{merchant}</SensitiveValue>
                  ) : income ? (
                    "Income"
                  ) : (
                    "Expense"
                  )}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <time
                    dateTime={transaction.transaction_date}
                    className="text-muted-foreground text-[0.6875rem] leading-4"
                  >
                    {formatCalendarDate(transaction.transaction_date)}
                  </time>
                  <FlowAmount
                    centavos={transaction.amount_centavos}
                    direction={income ? "in" : "out"}
                    className="min-w-0 font-mono text-xs leading-4 font-semibold [overflow-wrap:anywhere]"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground mt-2 text-xs leading-5">
          {transactions === null
            ? "Couldn’t load recent transactions."
            : "No transactions yet."}
        </p>
      )}
      <Link
        href="/money/transactions"
        className="text-primary focus-visible:ring-ring mt-auto inline-flex min-h-11 items-center gap-1 self-start rounded-md pt-1 text-xs leading-4 font-semibold focus-visible:ring-2 focus-visible:outline-none"
      >
        View all transactions
        <ArrowRight aria-hidden="true" className="size-3 shrink-0" />
      </Link>
    </section>
  );
}

function MoneyTile({
  href,
  icon: Icon,
  label,
  value,
  children,
}: {
  href: Route;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        dashboardTileClass,
        "group hover:ring-primary/35 focus-visible:ring-ring hover:bg-background/80 flex flex-col transition-[box-shadow,background-color] focus-visible:ring-2 focus-visible:outline-none",
      )}
    >
      <span className="text-muted-foreground flex items-center justify-between gap-2 text-xs font-medium">
        <span className="flex min-w-0 items-center gap-2">
          <Icon aria-hidden="true" className="text-primary size-3.5 shrink-0" />
          {label}
        </span>
        <ArrowRight
          aria-hidden="true"
          className="group-hover:text-primary size-3 shrink-0 transition-colors max-sm:hidden"
        />
      </span>
      <span className="mt-2 block font-mono text-lg leading-tight font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
        {value}
      </span>
      {children}
    </Link>
  );
}

export function FinancialOverview({
  financial,
  monthName,
  recentTransactions,
  pace,
}: {
  financial: FinancialSnapshot;
  monthName: string;
  recentTransactions: readonly RecentTransaction[] | null;
  /** This month's progress, for an even-pace marker on the budget. */
  pace?: MonthPace;
}) {
  const budget = budgetUsage(
    financial.remaining_budget_centavos,
    financial.expense_month_centavos,
  );
  const payday = paydayLabel(financial.days_until_payday);

  return (
    <section
      aria-labelledby="financial-snapshot"
      className={cn(dashboardCardClass, "flex flex-col")}
    >
      <DashboardCardHeading
        id="financial-snapshot"
        icon={WalletCards}
        title="Financial position"
        description="Where your money stands now"
        action={{ href: "/money/accounts", label: "Money" }}
      />

      <dl className="mt-6 min-w-0">
        <dt className="text-muted-foreground text-xs font-medium">
          Available balance
        </dt>
        <dd className="mt-2 min-w-0 font-mono text-[clamp(2.125rem,10vw,2.875rem)] leading-none font-semibold tracking-[-0.025em] [overflow-wrap:anywhere] break-words">
          <MoneyAmount
            centavos={financial.total_balance_centavos}
            quietCentavos
          />
        </dd>
        <dd className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="text-muted-foreground text-xs">
            Across active accounts
          </span>
          {payday ? (
            <span className="text-positive text-xs font-medium">{payday}</span>
          ) : null}
        </dd>
      </dl>

      <div className="mt-4 grid gap-3 @[16rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
        <MoneyTile
          href="/money/budget"
          icon={ChartPie}
          label={budget?.over ? "Over budget by" : "Budget left"}
          value={
            budget ? (
              <MoneyAmount
                centavos={Math.abs(budget.leftCentavos)}
                quietCentavos
                className={cn(budget.over && "text-destructive")}
              />
            ) : (
              <span className="text-muted-foreground font-sans text-base font-medium tracking-normal">
                No budget set
              </span>
            )
          }
        >
          {budget ? (
            <>
              <span className="mt-3 block">
                <Bar
                  share={budget.ratio}
                  className={
                    budget.over
                      ? "bg-destructive"
                      : "from-primary-solid to-primary bg-gradient-to-r"
                  }
                  marker={
                    pace?.phase === "current" ? pace.elapsedRatio : undefined
                  }
                />
              </span>
              <span className="text-muted-foreground mt-2 block text-xs leading-5">
                {budget.plannedCentavos > 0 ? (
                  <>
                    {Math.round(budget.ratio * 100)}% of{" "}
                    <MoneyAmount
                      centavos={budget.plannedCentavos}
                      className="font-mono"
                    />{" "}
                    used
                  </>
                ) : (
                  "Spending with nothing planned"
                )}
                {pace?.phase === "current" ? (
                  <span className="block">
                    Day {pace.daysElapsed} of {pace.daysInMonth}
                  </span>
                ) : null}
              </span>
            </>
          ) : (
            <span className="text-primary mt-2 block text-xs leading-5 font-semibold">
              Plan {monthName}
            </span>
          )}
        </MoneyTile>
        <MoneyTile
          href="/debts"
          icon={Landmark}
          label="Debt remaining"
          value={
            <MoneyAmount
              centavos={financial.debt_remaining_centavos}
              quietCentavos
            />
          }
        >
          <span className="text-muted-foreground mt-2 block text-xs leading-5 break-words">
            {financial.next_financial_deadline
              ? `Next due ${formatCalendarDate(financial.next_financial_deadline)}`
              : "No active deadline"}
          </span>
        </MoneyTile>
        <RecentTransactions transactions={recentTransactions} />
      </div>

      <div className="mt-auto flex justify-end pt-2">
        <Link
          href="/money/runway"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center gap-1 rounded-md px-1 text-xs font-medium focus-visible:ring-2 focus-visible:outline-none"
        >
          View runway <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      </div>
    </section>
  );
}
