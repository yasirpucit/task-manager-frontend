import { cloneElement, type ReactElement } from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Dashboard from "@/pages/Dashboard";
import { dashboardApi } from "@/api/dashboardApi";
import { TaskPriority, TaskStatus } from "@/constants/enum";
import { CardStatistics } from "@/types/dashboard";
import { Task } from "@/types/task";

// Replace the API module so no test ever reaches the backend.
vi.mock("@/api/dashboardApi", () => ({
  dashboardApi: {
    getCardStatistics: vi.fn(),
    getTaskAnalytics: vi.fn(),
  },
}));

// jsdom has no layout, so give the chart a fixed size to render into.
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactElement }) =>
      cloneElement(children, { width: 600, height: 300 }),
  };
});

const mockedDashboardApi = vi.mocked(dashboardApi);

// The API functions are typed as returning AxiosResponse, but at runtime
// they resolve to the unwrapped body. Cast once here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const resolved = (value: unknown) => Promise.resolve(value as any);

const stats = (overrides: Partial<CardStatistics> = {}): CardStatistics => ({
  totalTasks: 0,
  totalCompletedTasks: 0,
  totalInProgressTasks: 0,
  totalUsers: 2,
  totalActiveUsers: 1,
  taskCompletionPercentage: 0,
  ...overrides,
});

const sampleTask: Task = {
  _id: "t1",
  title: "Write report",
  description: "Quarterly numbers",
  status: TaskStatus.PENDING,
  priority: TaskPriority.HIGH,
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const mockDashboard = (
  cardStats: CardStatistics,
  analytics: { latestTasks: Task[]; taskDistribution: Record<string, number> }
) => {
  mockedDashboardApi.getCardStatistics.mockImplementation(() =>
    resolved({ data: cardStats })
  );
  mockedDashboardApi.getTaskAnalytics.mockImplementation(() =>
    resolved({ data: analytics })
  );
};

const LocationDisplay = () => {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}`}</div>
  );
};

const renderDashboard = () =>
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/tasks" element={<LocationDisplay />} />
      </Routes>
    </MemoryRouter>
  );

const barFill = (bar: HTMLElement) => bar.firstElementChild as HTMLElement;

describe("Dashboard page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Task Distribution", () => {
    it("sizes each bar by its share of total tasks", async () => {
      mockDashboard(
        stats({ totalTasks: 4, totalCompletedTasks: 1 }),
        {
          latestTasks: [sampleTask],
          taskDistribution: { pending: 3, completed: 1 },
        }
      );
      renderDashboard();

      const pending = await screen.findByRole("progressbar", {
        name: "Pending tasks",
      });
      const completed = screen.getByRole("progressbar", {
        name: "Completed tasks",
      });
      const inProgress = screen.getByRole("progressbar", {
        name: "In progress tasks",
      });
      const cancelled = screen.getByRole("progressbar", {
        name: "Cancelled tasks",
      });

      expect(pending).toHaveAttribute("aria-valuenow", "75");
      expect(pending).toHaveAttribute("aria-valuemin", "0");
      expect(pending).toHaveAttribute("aria-valuemax", "100");
      expect(barFill(pending).style.width).toBe("75%");

      expect(completed).toHaveAttribute("aria-valuenow", "25");
      expect(barFill(completed).style.width).toBe("25%");

      // Missing keys count as 0.
      expect(inProgress).toHaveAttribute("aria-valuenow", "0");
      expect(barFill(inProgress).style.width).toBe("0%");
      expect(cancelled).toHaveAttribute("aria-valuenow", "0");

      expect(screen.getByText("Pending · 3 tasks · 75%")).toBeInTheDocument();
      expect(screen.getByText("Completed · 1 task · 25%")).toBeInTheDocument();
      expect(
        screen.getByText("In progress · 0 tasks · 0%")
      ).toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    });

    it("shows empty bars with no NaN when there are 0 tasks", async () => {
      mockDashboard(stats({ totalTasks: 0 }), {
        latestTasks: [],
        taskDistribution: {},
      });
      renderDashboard();

      await screen.findByText("Task Distribution");
      const bars = screen.getAllByRole("progressbar");
      expect(bars).toHaveLength(4);
      bars.forEach((bar) => {
        expect(bar).toHaveAttribute("aria-valuenow", "0");
        expect(barFill(bar).style.width).toBe("0%");
      });
      expect(screen.getByText("Pending · 0 tasks · 0%")).toBeInTheDocument();
      expect(screen.queryByText(/NaN|Infinity/)).not.toBeInTheDocument();
    });
  });

  // Tests for the bar chart card at the bottom of the Dashboard.
  describe("Task Distribution Chart", () => {
    // Finds the chart card by its title so queries stay inside it and don't
    // clash with the progress-bar "Task Distribution" card.
    const chartCard = () =>
      screen.findByRole("region", { name: "Task Distribution Chart" });

    it("renders a chart card summarising every status count", async () => {
      mockDashboard(stats({ totalTasks: 10 }), {
        latestTasks: [sampleTask],
        taskDistribution: {
          pending: 2,
          "in-progress": 3,
          completed: 5,
          cancelled: 0,
        },
      });
      renderDashboard();

      const card = await chartCard();
      const chart = within(card).getByRole("img", {
        name: "Task distribution: Pending 2, In progress 3, Completed 5, Cancelled 0",
      });
      expect(chart).toBeInTheDocument();
      // One axis label per status, in order.
      for (const label of ["Pending", "In progress", "Completed", "Cancelled"]) {
        expect(within(chart).getByText(label)).toBeInTheDocument();
      }
      expect(within(card).queryByText("No tasks to display")).not.toBeInTheDocument();
      // The progress-bar card is still there and unchanged.
      expect(screen.getAllByRole("progressbar")).toHaveLength(4);
    });

    it("shows the status label and count in a tooltip on hover", async () => {
      mockDashboard(stats({ totalTasks: 10 }), {
        latestTasks: [sampleTask],
        taskDistribution: {
          pending: 2,
          "in-progress": 3,
          completed: 5,
          cancelled: 0,
        },
      });
      renderDashboard();

      const card = await chartCard();
      const chart = within(card).getByRole("img");
      const wrapper = chart.querySelector(".recharts-wrapper") as HTMLElement;
      expect(wrapper).not.toBeNull();

      // Hover at the centre of the "Completed" band: the x-axis tick for that
      // status is drawn at the band's centre, so read its position from the
      // rendered chart instead of hardcoding pixel values.
      const tick = within(chart).getByText("Completed").closest("text");
      expect(tick).not.toBeNull();
      const x = Number(tick?.getAttribute("x"));
      expect(Number.isFinite(x)).toBe(true);
      fireEvent.mouseMove(wrapper, {
        clientX: x,
        clientY: 100,
        pageX: x,
        pageY: 100,
      });

      const tooltip = await waitFor(() => {
        const el = card.querySelector(
          ".recharts-tooltip-wrapper"
        ) as HTMLElement | null;
        expect(el).not.toBeNull();
        expect(el).toHaveTextContent("Completed");
        return el as HTMLElement;
      });
      expect(within(tooltip).getByText("Completed")).toBeInTheDocument();
      expect(within(tooltip).getByText("Tasks")).toBeInTheDocument();
      expect(within(tooltip).getByText("5")).toBeInTheDocument();
    });

    it("shows a legend with every status label below the chart", async () => {
      mockDashboard(stats({ totalTasks: 10 }), {
        latestTasks: [sampleTask],
        taskDistribution: {
          pending: 2,
          "in-progress": 3,
          completed: 5,
          cancelled: 0,
        },
      });
      renderDashboard();

      const card = await chartCard();
      // The aria-label still lists all four statuses with their counts.
      expect(
        within(card).getByRole("img", {
          name: "Task distribution: Pending 2, In progress 3, Completed 5, Cancelled 0",
        })
      ).toBeInTheDocument();
      const legend = within(card).getByRole("list", { name: "Chart legend" });
      const items = within(legend).getAllByRole("listitem");
      expect(items.map((item) => item.textContent)).toEqual([
        "Pending",
        "In progress",
        "Completed",
        "Cancelled",
      ]);
    });

    it("shows no legend in the empty state", async () => {
      mockDashboard(stats({ totalTasks: 0 }), {
        latestTasks: [],
        taskDistribution: {},
      });
      renderDashboard();

      const card = await chartCard();
      expect(within(card).getByText("No tasks to display")).toBeInTheDocument();
      expect(
        within(card).queryByRole("list", { name: "Chart legend" })
      ).not.toBeInTheDocument();
    });

    it("shows a missing or non-numeric status as 0", async () => {
      mockDashboard(stats({ totalTasks: 4 }), {
        latestTasks: [sampleTask],
        taskDistribution: {
          pending: 3,
          completed: 1,
          cancelled: "oops" as unknown as number,
        },
      });
      renderDashboard();

      const card = await chartCard();
      expect(
        within(card).getByRole("img", {
          name: "Task distribution: Pending 3, In progress 0, Completed 1, Cancelled 0",
        })
      ).toBeInTheDocument();
    });

    it("shows the empty state when there are 0 tasks", async () => {
      mockDashboard(stats({ totalTasks: 0 }), {
        latestTasks: [],
        taskDistribution: {},
      });
      renderDashboard();

      const card = await chartCard();
      expect(within(card).getByText("No tasks to display")).toBeInTheDocument();
      expect(within(card).queryByRole("img")).not.toBeInTheDocument();
    });

    it("shows the empty state when the distribution is missing", async () => {
      mockDashboard(stats({ totalTasks: 3 }), {
        latestTasks: [sampleTask],
        taskDistribution: undefined as unknown as Record<string, number>,
      });
      renderDashboard();

      const card = await chartCard();
      expect(within(card).getByText("No tasks to display")).toBeInTheDocument();
      expect(within(card).queryByRole("img")).not.toBeInTheDocument();
    });
  });

  describe("Recent Tasks empty state", () => {
    it("shows a Create task button that opens the create flow", async () => {
      const user = userEvent.setup();
      mockDashboard(stats(), { latestTasks: [], taskDistribution: {} });
      renderDashboard();

      const recentCard = (await screen.findByText("Recent Tasks")).closest(
        ".rounded-lg"
      ) as HTMLElement;
      expect(within(recentCard).getByText("No tasks yet")).toBeInTheDocument();

      await user.click(
        within(recentCard).getByRole("button", { name: "Create task" })
      );

      expect(await screen.findByTestId("location")).toHaveTextContent(
        "/tasks?create=1"
      );
    });

    it("lists tasks instead of the empty state when there are tasks", async () => {
      mockDashboard(stats({ totalTasks: 1 }), {
        latestTasks: [sampleTask],
        taskDistribution: { pending: 1 },
      });
      renderDashboard();

      expect(await screen.findByText("Write report")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Create task" })
      ).not.toBeInTheDocument();
    });
  });

  describe("Completion Rate card", () => {
    it("is neutral with 'No tasks yet' when there are 0 tasks", async () => {
      mockDashboard(stats({ totalTasks: 0 }), {
        latestTasks: [],
        taskDistribution: {},
      });
      renderDashboard();

      const icon = await screen.findByTestId("stat-icon-Completion Rate");
      expect(icon).toHaveClass("text-muted-foreground");
      expect(icon).not.toHaveClass("text-purple-600");
      expect(icon.parentElement).toHaveClass("bg-muted");
      expect(screen.queryByText("Overall progress")).not.toBeInTheDocument();
      // One in the Completion Rate card, one in the Recent Tasks empty state.
      expect(screen.getAllByText("No tasks yet")).toHaveLength(2);
    });

    it("uses the purple accent with tasks", async () => {
      mockDashboard(
        stats({
          totalTasks: 4,
          totalCompletedTasks: 1,
          taskCompletionPercentage: 25,
        }),
        {
          latestTasks: [sampleTask],
          taskDistribution: { pending: 3, completed: 1 },
        }
      );
      renderDashboard();

      const icon = await screen.findByTestId("stat-icon-Completion Rate");
      expect(icon).toHaveClass("text-purple-600");
      expect(icon.parentElement).toHaveClass("bg-purple-100", "rounded-full");
      expect(screen.getByText("Overall progress")).toBeInTheDocument();
      expect(screen.queryByText("No tasks yet")).not.toBeInTheDocument();
    });
  });

  describe("page header", () => {
    it("has a New task button that opens the create flow on the Tasks page", async () => {
      const user = userEvent.setup();
      mockDashboard(stats({ totalTasks: 1 }), {
        latestTasks: [sampleTask],
        taskDistribution: { pending: 1 },
      });
      renderDashboard();

      await screen.findByText("Write report");
      await user.click(screen.getByRole("button", { name: "New task" }));

      expect(await screen.findByTestId("location")).toHaveTextContent(
        "/tasks?create=1"
      );
    });
  });

  describe("stat cards", () => {
    it("shows each icon in a coloured circle", async () => {
      mockDashboard(stats({ totalTasks: 1, taskCompletionPercentage: 10 }), {
        latestTasks: [sampleTask],
        taskDistribution: { pending: 1 },
      });
      renderDashboard();

      const expected: Record<string, string> = {
        "Total Tasks": "bg-blue-100",
        "In Progress": "bg-amber-100",
        "Total Users": "bg-green-100",
        "Completion Rate": "bg-purple-100",
      };
      for (const [title, circle] of Object.entries(expected)) {
        const icon = await screen.findByTestId(`stat-icon-${title}`);
        expect(icon.parentElement).toHaveClass(circle, "rounded-full");
      }
    });
  });

  describe("Recent Tasks list", () => {
    const manyTasks: Task[] = Array.from({ length: 7 }, (_, i) => ({
      ...sampleTask,
      _id: `t${i + 1}`,
      title: `Task ${i + 1}`,
      status: i % 2 === 0 ? TaskStatus.PENDING : TaskStatus.COMPLETED,
    }));

    it("shows at most 5 tasks, each with a status badge", async () => {
      mockDashboard(stats({ totalTasks: 7 }), {
        latestTasks: manyTasks,
        taskDistribution: { pending: 4, completed: 3 },
      });
      renderDashboard();

      const list = await screen.findByRole("list", { name: "Recent tasks" });
      const rows = within(list).getAllByRole("listitem");
      expect(rows).toHaveLength(5);

      for (let i = 1; i <= 5; i++) {
        expect(within(list).getByText(`Task ${i}`)).toBeInTheDocument();
      }
      expect(screen.queryByText("Task 6")).not.toBeInTheDocument();
      expect(screen.queryByText("Task 7")).not.toBeInTheDocument();

      rows.forEach((row, i) => {
        const badge = within(row).getByTestId("recent-task-status");
        expect(badge).toHaveTextContent(
          i % 2 === 0 ? "Pending" : "Completed"
        );
        expect(badge).toHaveClass("rounded-full");
      });
      expect(within(rows[1]).getByTestId("recent-task-status")).toHaveClass(
        "text-accent"
      );
    });

    it("has a View all link to the Tasks page", async () => {
      const user = userEvent.setup();
      mockDashboard(stats({ totalTasks: 1 }), {
        latestTasks: [sampleTask],
        taskDistribution: { pending: 1 },
      });
      renderDashboard();

      const link = await screen.findByRole("link", { name: "View all" });
      expect(link).toHaveAttribute("href", "/tasks");

      await user.click(link);
      expect(await screen.findByTestId("location")).toHaveTextContent(
        /^\/tasks$/
      );
    });
  });

  describe("loading state", () => {
    it("shows skeletons instead of zeros while loading", () => {
      mockedDashboardApi.getCardStatistics.mockImplementation(
        () => new Promise(() => {})
      );
      mockedDashboardApi.getTaskAnalytics.mockImplementation(
        () => new Promise(() => {})
      );
      renderDashboard();

      expect(
        screen.getByRole("status", { name: "Loading dashboard data" })
      ).toBeInTheDocument();
      expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
      expect(
        screen.queryByText("Loading dashboard...")
      ).not.toBeInTheDocument();
      expect(screen.queryByText("0%")).not.toBeInTheDocument();
      expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 1, name: "Dashboard" })
      ).toBeInTheDocument();
    });
  });

  it("keeps the error state when loading fails", async () => {
    mockedDashboardApi.getCardStatistics.mockImplementation(() =>
      Promise.reject(new Error("boom"))
    );
    mockedDashboardApi.getTaskAnalytics.mockImplementation(() =>
      resolved({ data: { latestTasks: [], taskDistribution: {} } })
    );
    renderDashboard();

    expect(
      await screen.findByText("Failed to fetch dashboard data")
    ).toBeInTheDocument();
  });
});
