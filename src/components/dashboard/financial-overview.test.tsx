import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PrivacyProvider } from "@/components/privacy/privacy-provider";
import {
  FinancialOverview,
  type FinancialSnapshot,
  type RecentTransaction,
} from "./financial-overview";

afterEach(() => {
  cleanup();
  localStorage.removeItem("atlas:privacy-mode:test-user");
  delete document.documentElement.dataset.atlasPrivacy;
});

const financial: FinancialSnapshot = {
  total_balance_centavos: 1_304_350,
  income_month_centavos: 5_050_000,
  expense_month_centavos: 4_097_500,
  remaining_budget_centavos: 952_500,
  debt_remaining_centavos: 14_491_900,
  next_financial_deadline: "2026-10-16",
  days_until_payday: 14,
};

const transactions: RecentTransaction[] = [
  {
    id: "t1",
    transaction_type: "expense",
    amount_centavos: 12550,
    merchant_or_source: "Sample café",
    transaction_date: "2026-10-03",
  },
  {
    id: "t2",
    transaction_type: "income",
    amount_centavos: 500000,
    merchant_or_source: null,
    transaction_date: "2026-10-01",
  },
];

describe("FinancialOverview", () => {
  it("leads with the available balance and keeps money links reachable", () => {
    render(
      <FinancialOverview
        financial={financial}
        monthName="October"
        recentTransactions={[]}
      />,
    );

    expect(screen.getByText("Available balance")).toBeInTheDocument();
    const balance = screen.getByText("Available balance").nextElementSibling;
    expect(balance).toHaveTextContent("₱13,043.50");
    expect(balance).toHaveClass("[overflow-wrap:anywhere]");
    expect(screen.getByText("Payday in 14 days")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Money" })).toHaveAttribute(
      "href",
      "/money/accounts",
    );
    expect(screen.getByRole("link", { name: "View runway" })).toHaveAttribute(
      "href",
      "/money/runway",
    );
  });

  it("keeps budget use and the next debt deadline in their own cards", () => {
    render(
      <FinancialOverview
        financial={financial}
        monthName="October"
        recentTransactions={[]}
      />,
    );

    const budget = screen.getByRole("link", { name: /Budget left/ });
    expect(budget).toHaveAttribute("href", "/money/budget");
    expect(budget).toHaveTextContent("₱9,525.00");
    expect(budget).toHaveTextContent("81% of ₱50,500.00 used");

    const debt = screen.getByRole("link", { name: /Debt remaining/ });
    expect(debt).toHaveAttribute("href", "/debts");
    expect(debt).toHaveTextContent("₱144,919.00");
    expect(debt).toHaveTextContent("Next due Oct 16, 2026");
  });

  it("shows how far through the month the budget is", () => {
    render(
      <FinancialOverview
        financial={financial}
        monthName="October"
        recentTransactions={[]}
        pace={{
          phase: "current",
          daysInMonth: 31,
          daysElapsed: 14,
          daysLeft: 18,
          elapsedRatio: 14 / 31,
        }}
      />,
    );

    expect(screen.getByRole("link", { name: /Budget left/ })).toHaveTextContent(
      "Day 14 of 31",
    );
  });

  it("shows recent transaction names, dates and signed amounts with a history link", () => {
    render(
      <FinancialOverview
        financial={financial}
        monthName="October"
        recentTransactions={transactions}
      />,
    );

    const recent = within(
      screen.getByRole("region", { name: "Recent transactions" }),
    );
    const [expense, income] = recent.getAllByRole("listitem");
    expect(expense).toHaveTextContent("Sample café");
    expect(expense).toHaveTextContent("Oct 3, 2026");
    expect(expense).toHaveTextContent("−₱125.50");
    expect(income).toHaveTextContent("Income");
    expect(income).toHaveTextContent("+₱5,000.00");
    expect(
      recent.getByRole("link", { name: "View all transactions" }),
    ).toHaveAttribute("href", "/money/transactions");
    expect(screen.queryByText("October so far")).not.toBeInTheDocument();
  });

  it("distinguishes a failed transaction read from no recorded transactions", () => {
    const { rerender } = render(
      <FinancialOverview
        financial={financial}
        monthName="October"
        recentTransactions={[]}
      />,
    );
    expect(screen.getByText("No transactions yet.")).toBeInTheDocument();
    rerender(
      <FinancialOverview
        financial={financial}
        monthName="October"
        recentTransactions={null}
      />,
    );
    expect(
      screen.getByText("Couldn’t load recent transactions."),
    ).toBeInTheDocument();
    expect(screen.queryByText("No transactions yet.")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View all transactions" }),
    ).toBeInTheDocument();
  });

  it("hides transaction names and amounts in privacy mode", async () => {
    localStorage.setItem("atlas:privacy-mode:test-user", "hidden");
    render(
      <PrivacyProvider userId="test-user">
        <FinancialOverview
          financial={financial}
          monthName="October"
          recentTransactions={transactions}
        />
      </PrivacyProvider>,
    );
    const recent = within(
      screen.getByRole("region", { name: "Recent transactions" }),
    );
    await waitFor(() => {
      expect(recent.queryByText("Sample café")).not.toBeInTheDocument();
      expect(recent.queryByText(/125\.50|5,000\.00/)).not.toBeInTheDocument();
    });
    expect(recent.getAllByLabelText("Hidden sensitive value")).toHaveLength(3);
  });

  it("names overspending and an unplanned month plainly", () => {
    const { rerender } = render(
      <FinancialOverview
        financial={{ ...financial, remaining_budget_centavos: -50_000 }}
        monthName="October"
        recentTransactions={[]}
      />,
    );

    expect(
      screen.getByRole("link", { name: /Over budget by\s*₱500\.00/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Budget left")).not.toBeInTheDocument();

    rerender(
      <FinancialOverview
        financial={{
          ...financial,
          remaining_budget_centavos: null,
          income_month_centavos: 0,
          expense_month_centavos: 0,
          next_financial_deadline: null,
          days_until_payday: null,
        }}
        monthName="October"
        recentTransactions={[]}
      />,
    );

    expect(
      screen.getByRole("link", { name: /No budget set.*Plan October/ }),
    ).toHaveAttribute("href", "/money/budget");
    expect(screen.getByText("No active deadline")).toBeInTheDocument();
    expect(screen.queryByText(/Payday/)).not.toBeInTheDocument();
  });

  it("keeps large balances visible", () => {
    render(
      <FinancialOverview
        financial={{
          ...financial,
          total_balance_centavos: 1_234_567_850,
          debt_remaining_centavos: 1_234_567_850,
        }}
        monthName="October"
        recentTransactions={[]}
      />,
    );

    expect(
      screen.getByText("Available balance").nextElementSibling,
    ).toHaveTextContent("₱12,345,678.50");
    expect(
      screen.getByRole("link", { name: /Debt remaining/ }),
    ).toHaveTextContent("₱12,345,678.50");
  });
});
