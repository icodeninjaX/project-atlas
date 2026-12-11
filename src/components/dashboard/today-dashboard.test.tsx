import {
  fireEvent,
  cleanup,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getWisdomQuote } from "@/lib/gratitude/gratitude-reflections";
import { TodayDashboard, type DashboardData } from "./today-dashboard";

vi.mock("@/lib/next-best-action/actions", () => ({
  chooseCareerFollowupAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

afterEach(cleanup);

const dashboard: DashboardData = {
  financial: {
    total_balance_centavos: 4_826_350,
    income_month_centavos: 5_050_000,
    expense_month_centavos: 3_142_575,
    remaining_budget_centavos: 852_425,
    debt_remaining_centavos: 14_491_900,
    next_financial_deadline: "2026-10-16",
    days_until_payday: 14,
  },
  tasks: { today: 5, overdue: 2, completed_today: 3, remaining_minutes: 140 },
  career: {
    active: 6,
    follow_up: 1,
    interviews: 2,
    offers: 0,
    submitted_month: 4,
  },
  goals: [
    {
      id: "g1",
      title: "Pay off the card",
      progress_percent: 62.4,
      area: "finance",
    },
  ],
  review_complete: false,
  priorities: [],
};

function renderToday(overrides: Partial<DashboardData> = {}) {
  return render(
    <TodayDashboard
      now={new Date("2026-10-01T15:30:00+08:00")}
      dashboard={{ ...dashboard, ...overrides }}
      recentTransactions={[]}
      dayline={{
        items: [
          {
            id: "t1",
            kind: "task",
            position: "NOW",
            title: "Finish the design pass",
            reason: "Due today · High priority",
            durationMinutes: 45,
            href: "/tasks?highlight=t1",
          },
        ],
        plannedMinutes: 45,
        capacityMinutes: 180,
        energyLevel: "medium",
      }}
      nextBestActions={[]}
      signals={[]}
      wisdomQuote={getWisdomQuote(0)}
    />,
  );
}

describe("TodayDashboard", () => {
  it("greets by the Manila time of day above the page title", () => {
    renderToday();

    expect(screen.getByText("Good afternoon")).toBeInTheDocument();
    expect(screen.getByText("Thursday, October 1")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Your day, mapped." }),
    ).toBeInTheDocument();
  });

  it("keeps the sections in reading order", () => {
    const { container } = renderToday();

    expect(
      Array.from(
        container.querySelectorAll("section[aria-labelledby]"),
        (section) => section.getAttribute("aria-labelledby"),
      ),
    ).toEqual([
      "dayline-title",
      "situation-title",
      "financial-snapshot",
      "recent-transactions-title",
      "dashboard-signals",
      "week-position",
    ]);
  });

  it("summarizes career, tasks and goals in Situation and keeps cash in Financial position", () => {
    renderToday();

    const situation = within(screen.getByRole("region", { name: "Situation" }));
    expect(situation.getAllByRole("link")).toHaveLength(3);
    expect(situation.queryByText("Available cash")).not.toBeInTheDocument();
    const financial = within(
      screen.getByRole("region", { name: "Financial position" }),
    );
    expect(financial.getByText("Available balance")).toBeInTheDocument();
    expect(financial.getByText("Payday in 14 days")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Tasks/ })).toHaveTextContent(
      "2 overdue5 due today · 2h 20m",
    );
    const career = within(situation.getByRole("link", { name: /^Career/ }));
    expect(career.getByText("1 overdue follow-up")).toBeInTheDocument();
    expect(
      career.getByText("Active applications").nextElementSibling,
    ).toHaveTextContent(/^6$/);
    expect(
      career.getByText("Interviewing").nextElementSibling,
    ).toHaveTextContent(/^2$/);
    expect(
      career.getByText("Applied this month").nextElementSibling,
    ).toHaveTextContent(/^4$/);
    expect(screen.getByRole("link", { name: /^Goals/ })).toHaveTextContent(
      "1 activePay off the card · 62%",
    );
  });

  it("shows zero career counts and plain details when there are no minutes or goals", () => {
    renderToday({
      tasks: { ...dashboard.tasks, remaining_minutes: 0 },
      career: {
        active: 0,
        follow_up: 0,
        interviews: 0,
        offers: 0,
        submitted_month: 0,
      },
      goals: [],
    });

    expect(screen.getByRole("link", { name: /^Tasks/ })).toHaveTextContent(
      /5 due today$/,
    );
    const career = within(screen.getByRole("link", { name: /^Career/ }));
    expect(career.getByText("No overdue follow-ups")).toBeInTheDocument();
    expect(career.getAllByText("0")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /^Goals/ })).toHaveTextContent(
      "Define an outcome",
    );
  });
});

it("keeps mobile Classic across visits and restores Compact on demand", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  try {
    const view = renderToday();
    expect(screen.getByText("45 of 180 min planned")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Switch to Classic" }));
    view.unmount();
    renderToday();
    expect(screen.queryByText("45 of 180 min planned")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Switch to Compact" }));
    expect(screen.getByText("45 of 180 min planned")).toBeInTheDocument();
  } finally {
    cleanup();
    localStorage.removeItem("atlas.today.mobile.layout.v1");
    vi.unstubAllGlobals();
  }
});
