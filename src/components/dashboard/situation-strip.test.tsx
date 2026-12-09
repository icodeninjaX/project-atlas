import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SituationStrip, type SituationItem } from "./situation-strip";

const items: SituationItem[] = [
  {
    label: "Career",
    value: "2 follow-ups",
    detail: "4 active applications",
    href: "/career",
    spanRows: true,
  },
  {
    label: "Tasks",
    value: "7 overdue",
    detail: "2 due today · 1 done",
    href: "/tasks?view=overdue",
    urgent: true,
    meter: 1 / 3,
  },
  {
    label: "Goals",
    value: "4 active",
    detail: "Learn Sales · 40%",
    href: "/goals",
    meter: 0.4,
  },
];

afterEach(cleanup);

describe("SituationStrip", () => {
  it("stacks three cards in reading order and spans Career across two rows when there is room", () => {
    render(<SituationStrip items={items} />);

    const heading = screen.getByRole("heading", { name: "Situation" });
    const grid = heading.parentElement?.nextElementSibling;
    const [career, tasks, goals] = screen.getAllByRole("link");

    expect(grid).toHaveClass("grid-cols-1", "@[17rem]:grid-cols-2");
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(career).toHaveAccessibleName(/^Career/);
    expect(career).toHaveAttribute("href", "/career");
    expect(career).toHaveClass("@[17rem]:row-span-2");
    expect(tasks).toHaveAccessibleName(/^Tasks/);
    expect(tasks).not.toHaveClass("@[17rem]:row-span-2");
    expect(goals).toHaveAccessibleName(/^Goals/);
    expect(goals).not.toHaveClass("@[17rem]:row-span-2");
  });

  it("marks urgent areas in words as well as color, and keeps meters decorative", () => {
    render(<SituationStrip items={items} />);

    const tasks = screen.getByRole("link", { name: /Tasks/ });
    expect(tasks).toHaveTextContent("7 overdue");
    expect(screen.getByText("7 overdue").parentElement).toHaveClass(
      "text-destructive",
    );
    expect(screen.getByText("4 active").parentElement).not.toHaveClass(
      "text-destructive",
    );
    // The meter repeats what the detail says, so it stays out of the
    // link's accessible name.
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Goals/ })).toHaveTextContent(
      "Learn Sales · 40%",
    );
  });
});
