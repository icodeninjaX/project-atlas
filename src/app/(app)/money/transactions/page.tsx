import { redirect } from "next/navigation";
import {
  TransactionWorkspace,
  type TransactionHistoryItem,
  type TransactionWorkspaceView,
} from "@/components/money/transaction-workspace";
import { TransactionSummary } from "@/components/money/transaction-summary";
import { PageHeading } from "@/components/shared/page-heading";
import { MoneyNavigation } from "@/components/money/money-navigation";
import { fetchIncomeExpenseTotals } from "@/lib/money/month-totals";
import { createClient } from "@/lib/supabase/server";
import { PageShell } from "@/components/shared/page-shell";

export const metadata = { title: "Transactions" };

const PAGE_SIZE = 100;
const TRANSACTION_COLUMNS =
  "id,account_id,category_id,transaction_type,amount_centavos,transaction_date,transaction_time,created_at,merchant_or_source,description,financial_accounts(name),transaction_categories(name,icon)";

function todayInManila() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function monthName(today: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "UTC",
    month: "long",
  }).format(new Date(`${today}T00:00:00Z`));
}

const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

function monthBounds(today: string) {
  const start = `${today.slice(0, 7)}-01`;
  const next = new Date(`${start}T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return { start, next: next.toISOString().slice(0, 10) };
}

export default async function TransactionsPage({
  searchParams,
}: PageProps<"/money/transactions">) {
  const query = await searchParams;
  const highlightId =
    typeof query.highlight === "string" ? query.highlight : undefined;
  const accountFilter =
    typeof query.account === "string" && UUID_PATTERN.test(query.account)
      ? query.account
      : null;
  const requestedPage =
    typeof query.page === "string" && /^[1-9]\d*$/.test(query.page)
      ? Number(query.page)
      : 1;
  const page = Number.isSafeInteger(requestedPage * PAGE_SIZE)
    ? requestedPage
    : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const today = todayInManila();
  const month = monthBounds(today);
  const supabase = await createClient();
  // With ?account=, filter before the row cap so that account's history is
  // complete rather than a slice of everyone's latest entries.
  const historyQuery = supabase
    ? accountFilter
      ? supabase
          .from("transactions")
          .select(TRANSACTION_COLUMNS)
          .eq("account_id", accountFilter)
      : supabase.from("transactions").select(TRANSACTION_COLUMNS)
    : null;
  const [
    accountsResult,
    categoriesResult,
    transactionsResult,
    preferencesResult,
    highlightedTransactionResult,
    monthTotals,
  ] =
    supabase && historyQuery
      ? await Promise.all([
          supabase
            .from("financial_account_balances")
            .select("id,name,account_type,provider_id,current_balance_centavos")
            .eq("is_archived", false)
            .order("name"),
          supabase
            .from("transaction_categories")
            .select("id,name,category_type,icon")
            .order("name"),
          historyQuery
            .order("transaction_date", { ascending: false })
            .order("transaction_time", { ascending: false, nullsFirst: false })
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(offset, offset + PAGE_SIZE),
          supabase
            .from("user_preferences")
            .select("default_account_id")
            .maybeSingle(),
          highlightId && UUID_PATTERN.test(highlightId)
            ? supabase
                .from("transactions")
                .select(TRANSACTION_COLUMNS)
                .eq("id", highlightId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
          // The month summary covers every account, whatever the history
          // shows, and every row however busy the month.
          fetchIncomeExpenseTotals(supabase, month.start, month.next),
        ])
      : [
          { data: [] },
          { data: [] },
          { data: [] },
          { data: null },
          { data: null },
          { incomeCentavos: 0, expenseCentavos: 0, entryCount: 0 },
        ];
  const rows = transactionsResult.data ?? [];
  if (
    page > 1 &&
    !rows.length &&
    !("error" in transactionsResult && transactionsResult.error)
  ) {
    redirect(
      accountFilter
        ? `/money/transactions?account=${accountFilter}`
        : "/money/transactions",
    );
  }
  const recentTransactions = rows.slice(0, PAGE_SIZE);
  const highlighted = highlightedTransactionResult.data;
  // A highlighted entry older than the history cap joins the list in its
  // dated place, so the history stays newest-first.
  const transactions =
    highlighted &&
    (!accountFilter || highlighted.account_id === accountFilter) &&
    !recentTransactions.some((transaction) => transaction.id === highlighted.id)
      ? [...recentTransactions, highlighted].sort(
          (left, right) =>
            right.transaction_date.localeCompare(left.transaction_date) ||
            // Untimed entries follow the timed ones of their day.
            (right.transaction_time ?? "").localeCompare(
              left.transaction_time ?? "",
            ) ||
            right.created_at.localeCompare(left.created_at),
        )
      : recentTransactions;
  const income = monthTotals.incomeCentavos;
  const expenses = monthTotals.expenseCentavos;
  const initialView: TransactionWorkspaceView =
    query.create === "true" || query.view === "record" ? "record" : "history";
  const transactionHistory: TransactionHistoryItem[] = transactions.map(
    (transaction) => {
      const account = transaction.financial_accounts as unknown as {
        name: string;
      } | null;
      const category = transaction.transaction_categories as unknown as {
        name: string;
        icon: string | null;
      } | null;

      return {
        id: transaction.id,
        account_id: transaction.account_id,
        category_id: transaction.category_id,
        transaction_type: transaction.transaction_type as "expense" | "income",
        amount_centavos: Number(transaction.amount_centavos),
        transaction_date: transaction.transaction_date,
        transaction_time: transaction.transaction_time,
        merchant_or_source: transaction.merchant_or_source,
        description: transaction.description,
        account_name: account?.name ?? null,
        category_name: category?.name ?? null,
        category_icon: category?.icon ?? null,
      };
    },
  );
  const accounts = (accountsResult.data ?? []).flatMap((account) =>
    account.id && account.name
      ? [
          {
            id: account.id,
            name: account.name,
            account_type: account.account_type ?? "other",
            provider_id: account.provider_id,
            current_balance_centavos: Number(
              account.current_balance_centavos ?? 0,
            ),
          },
        ]
      : [],
  );

  return (
    <PageShell>
      <PageHeading
        eyebrow="Money / Transactions"
        title="Money movement"
        description="Income and expenses change balances. Transfers stay separate and never inflate either total."
        compactOnMobile
      />
      <MoneyNavigation currentHref="/money/transactions" />
      <TransactionWorkspace
        accounts={accounts}
        categories={categoriesResult.data ?? []}
        transactions={transactionHistory}
        today={today}
        defaultAccountId={preferencesResult.data?.default_account_id}
        initialView={initialView}
        highlightId={highlightId ?? null}
        accountFilter={accountFilter}
        page={page}
        hasNextPage={rows.length > PAGE_SIZE}
        summary={
          <TransactionSummary
            monthLabel={monthName(today)}
            income={income}
            expenses={expenses}
            entryCount={monthTotals.entryCount}
          />
        }
      />
    </PageShell>
  );
}
