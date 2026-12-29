import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders } from "axios";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Tasks from "@/pages/Tasks";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { tasksApi } from "@/api/taskApi";
import { userApi } from "@/api/userApi";
import { TaskPriority, TaskStatus } from "@/constants/enum";
import { Task } from "@/types/task";

// Replace the API modules so no test ever reaches the backend.
vi.mock("@/api/taskApi", () => ({
  tasksApi: {
    getTasks: vi.fn(),
    getTaskById: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

vi.mock("@/api/userApi", () => ({
  userApi: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    getAllPaginated: vi.fn(),
  },
}));

const mockedTasksApi = vi.mocked(tasksApi);
const mockedUserApi = vi.mocked(userApi);

const sampleTasks: Task[] = [
  {
    _id: "t1",
    title: "Write report",
    description: "Quarterly numbers",
    status: TaskStatus.PENDING,
    priority: TaskPriority.HIGH,
    assignedTo: { _id: "u1", name: "Alice", email: "alice@example.com" },
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    _id: "t2",
    title: "Fix bug",
    description: "Login page crash",
    status: TaskStatus.IN_PROGRESS,
    priority: TaskPriority.LOW,
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

// axiosClient's response interceptor unwraps response.data, so the API
// functions resolve to the response body: { data: {...} }.
const tasksResponse = (tasks: Task[]) => ({
  data: {
    tasks,
    pagination: {
      skip: 0,
      limit: 10,
      total: tasks.length,
      totalPages: 1,
      page: 1,
    },
  },
});

// The API functions are typed as returning AxiosResponse, but at runtime
// they resolve to the unwrapped body. Cast once here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const resolved = (value: unknown) => Promise.resolve(value as any);

const apiError = (message: string, status = 500) =>
  new AxiosError(message, String(status), undefined, undefined, {
    status,
    statusText: "Error",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { message },
  });

const LocationDisplay = () => {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}`}</div>
  );
};

const renderTasks = (initialPath = "/tasks") =>
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/tasks"
            element={
              <>
                <Tasks />
                <LocationDisplay />
              </>
            }
          />
        </Routes>
        <Toaster />
      </MemoryRouter>
    </TooltipProvider>
  );

const rowFor = async (title: string) => {
  const cell = await screen.findByText(title);
  const row = cell.closest("tr");
  if (!row) throw new Error(`No table row found for "${title}"`);
  return row;
};

// Each row's action buttons are icon-only: [edit, delete].
const actionButtons = (row: HTMLElement) => {
  const [edit, remove] = within(row).getAllByRole("button");
  return { edit, remove };
};

describe("Tasks page", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockedUserApi.getAll.mockImplementation(() =>
      resolved({ data: [{ _id: "u1", name: "Alice" }] })
    );
    mockedTasksApi.getTasks.mockImplementation(() =>
      resolved(tasksResponse(sampleTasks))
    );
  });

  it("renders the task list from the API", async () => {
    renderTasks();

    const firstRow = await rowFor("Write report");
    expect(within(firstRow).getByText("Quarterly numbers")).toBeInTheDocument();
    expect(within(firstRow).getByText("pending")).toBeInTheDocument();
    expect(within(firstRow).getByText("high")).toBeInTheDocument();
    expect(within(firstRow).getByText("Alice")).toBeInTheDocument();

    const secondRow = await rowFor("Fix bug");
    expect(within(secondRow).getByText("--")).toBeInTheDocument();

    expect(mockedTasksApi.getTasks).toHaveBeenCalledWith(0, 10);
  });

  it("shows the helper text directly under the heading", async () => {
    renderTasks();
    await rowFor("Write report");

    const helper = screen.getByText("All your tasks in one place");
    expect(helper.tagName).toBe("P");
    expect(helper).toHaveClass("text-muted-foreground", "mt-1");
    // The helper sits right after the heading row that holds the h1.
    const heading = screen.getByRole("heading", { level: 1 });
    expect(helper.previousElementSibling).toBe(heading.parentElement);
    expect(
      screen.queryByText("Manage and track all your tasks")
    ).not.toBeInTheDocument();
  });

  describe("rows per page", () => {
    // Mirrors the server: pages a fixed set of 45 tasks by skip/limit.
    const TOTAL = 45;
    const pagedResponse = (skip: number, limit: number) => {
      const count = Math.max(0, Math.min(limit, TOTAL - skip));
      const tasks: Task[] = Array.from({ length: count }, (_, i) => ({
        _id: `t${skip + i + 1}`,
        title: `Task ${skip + i + 1}`,
        description: "",
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        updatedAt: "2026-01-01T00:00:00.000Z",
      }));
      return {
        data: {
          tasks,
          pagination: {
            skip,
            limit,
            total: TOTAL,
            totalPages: Math.ceil(TOTAL / limit),
            page: Math.floor(skip / limit) + 1,
          },
        },
      };
    };

    beforeEach(() => {
      mockedTasksApi.getTasks.mockImplementation((skip, limit) =>
        resolved(pagedResponse(skip, limit))
      );
    });

    it("starts with 10 rows per page", async () => {
      renderTasks();

      await rowFor("Task 10");
      expect(screen.queryByText("Task 11")).not.toBeInTheDocument();
      expect(
        screen.getByRole("combobox", { name: "Rows per page" })
      ).toHaveTextContent("10");
      expect(mockedTasksApi.getTasks).toHaveBeenCalledWith(0, 10);
    });

    it("re-fetches from page 1 with the new limit and updates the page count", async () => {
      const user = userEvent.setup();
      renderTasks();
      await rowFor("Task 1");

      // Move to page 2 first so we can check the reset to page 1.
      await user.click(screen.getByRole("button", { name: "2" }));
      await rowFor("Task 11");
      expect(mockedTasksApi.getTasks).toHaveBeenLastCalledWith(10, 10);

      await user.click(screen.getByRole("combobox", { name: "Rows per page" }));
      await user.click(await screen.findByRole("option", { name: "20" }));

      await rowFor("Task 20");
      expect(mockedTasksApi.getTasks).toHaveBeenLastCalledWith(0, 20);
      expect(screen.getByText("Task 1")).toBeInTheDocument();
      expect(screen.queryByText("Task 21")).not.toBeInTheDocument();

      // 45 tasks at 20 per page = 3 pages.
      expect(screen.getByRole("button", { name: "3" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "4" })
      ).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "1" })).toHaveClass(
        "bg-primary"
      );
    });

    it("shows everything on one page with 50 rows per page", async () => {
      const user = userEvent.setup();
      renderTasks();
      await rowFor("Task 1");

      await user.click(screen.getByRole("combobox", { name: "Rows per page" }));
      await user.click(await screen.findByRole("option", { name: "50" }));

      await rowFor("Task 45");
      expect(mockedTasksApi.getTasks).toHaveBeenLastCalledWith(0, 50);
      expect(screen.getByRole("button", { name: "<" })).toBeDisabled();
      expect(screen.getByRole("button", { name: ">" })).toBeDisabled();
    });
  });

  describe("total task count badge beside the heading", () => {
    it("shows the overall total beside the heading, not the rows on the current page", async () => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        resolved({
          data: {
            tasks: sampleTasks,
            pagination: {
              skip: 0,
              limit: 10,
              total: 12,
              totalPages: 2,
              page: 1,
            },
          },
        })
      );
      renderTasks();

      const badge = await screen.findByText("Total: 12");
      expect(mockedTasksApi.getTasks).toHaveBeenCalledTimes(1);

      // Small purple pill (same bg as the Dashboard Completion Rate icon),
      // a sibling of the h1 on the same row.
      expect(badge).toHaveClass(
        "text-xs",
        "font-medium",
        "rounded-full",
        "px-2.5",
        "py-0.5",
        "bg-purple-100",
        "dark:bg-purple-500/20",
        "text-purple-700",
        "dark:text-purple-300"
      );
      expect(badge).not.toHaveClass("bg-muted", "text-3xl");
      const heading = screen.getByRole("heading", { level: 1 });
      expect(heading).not.toContainElement(badge);
      expect(badge.parentElement).toBe(heading.parentElement);
      expect(badge.parentElement).toHaveClass("flex", "items-center");

      // Not in the table footer, which keeps its own controls.
      const footer = screen.getByRole("button", { name: "<" }).parentElement
        ?.parentElement as HTMLElement;
      expect(footer).not.toContainElement(badge);
      expect(footer).not.toHaveTextContent(/Total/);
      expect(
        within(footer).getByRole("combobox", { name: "Rows per page" })
      ).toBeInTheDocument();
      expect(
        within(footer).getByRole("button", { name: "2" })
      ).toBeInTheDocument();
    });

    it("keeps the heading's accessible name as 'Tasks'", async () => {
      renderTasks();
      await rowFor("Write report");
      expect(await screen.findByText("Total: 2")).toBeInTheDocument();

      const heading = screen.getByRole("heading", { level: 1 });
      expect(heading).toHaveAccessibleName("Tasks");
      expect(heading).toHaveClass("text-3xl", "font-bold", "text-foreground");
    });

    it("does not show the count when loading fails", async () => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        Promise.reject(apiError("Database unavailable"))
      );
      renderTasks();

      await screen.findByText("Failed to load tasks");
      expect(screen.queryByText(/^Total:/)).not.toBeInTheDocument();
    });

    it("does not show the count when there are no tasks", async () => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        resolved(tasksResponse([]))
      );
      renderTasks();

      await screen.findByText("No tasks available");
      expect(screen.queryByText(/Total/)).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(
        "Tasks"
      );
    });

    it("does not show the count while loading", async () => {
      mockedTasksApi.getTasks.mockImplementation(
        () => new Promise(() => {})
      );
      renderTasks();

      expect(await screen.findByText("Loading...")).toBeInTheDocument();
      expect(screen.queryByText(/Total/)).not.toBeInTheDocument();
    });
  });

  it("shows the empty state when there are no tasks", async () => {
    mockedTasksApi.getTasks.mockImplementation(() =>
      resolved(tasksResponse([]))
    );
    renderTasks();

    expect(await screen.findByText("No tasks available")).toBeInTheDocument();
  });

  it("creates a task and refreshes the list", async () => {
    const user = userEvent.setup();
    mockedTasksApi.createTask.mockImplementation(() => resolved({ data: {} }));
    renderTasks();
    await rowFor("Write report");

    const newTask: Task = {
      _id: "t3",
      title: "Plan sprint",
      description: "Next two weeks",
      status: TaskStatus.PENDING,
      priority: TaskPriority.MEDIUM,
      updatedAt: "2026-01-03T00:00:00.000Z",
    };
    mockedTasksApi.getTasks.mockImplementation(() =>
      resolved(tasksResponse([...sampleTasks, newTask]))
    );

    await user.click(screen.getByRole("button", { name: /add task/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Title"), "Plan sprint");
    await user.type(
      within(dialog).getByLabelText("Description"),
      "Next two weeks"
    );
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(mockedTasksApi.createTask).toHaveBeenCalledWith({
        title: "Plan sprint",
        description: "Next two weeks",
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        assignedTo: "",
      })
    );
    expect(await screen.findByText("Task created")).toBeInTheDocument();
    expect(await rowFor("Plan sprint")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });

  describe("Add Task tooltip", () => {
    it("shows 'Create a new task' when hovering the Add Task button", async () => {
      const user = userEvent.setup();
      renderTasks();
      await rowFor("Write report");

      const button = screen.getByRole("button", { name: "Add Task" });
      await user.hover(button);

      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "Create a new task"
      );
      // The tooltip describes the button but does not replace its name.
      expect(button).toHaveAccessibleName("Add Task");
      expect(button).not.toHaveAttribute("aria-label");
    });

    it("shows the tooltip when the Add Task button gets keyboard focus", async () => {
      const user = userEvent.setup();
      renderTasks();
      await rowFor("Write report");

      await user.tab();

      expect(screen.getByRole("button", { name: "Add Task" })).toHaveFocus();
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "Create a new task"
      );
    });

    it("still opens the Add New Task modal on click", async () => {
      const user = userEvent.setup();
      renderTasks();
      await rowFor("Write report");

      await user.click(screen.getByRole("button", { name: "Add Task" }));

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Add New Task")).toBeInTheDocument();
    });
  });

  it("does not create a task without a title", async () => {
    const user = userEvent.setup();
    renderTasks();
    await rowFor("Write report");

    await user.click(screen.getByRole("button", { name: /add task/i }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(mockedTasksApi.createTask).not.toHaveBeenCalled();
  });

  it("edits a task with its existing values pre-filled", async () => {
    const user = userEvent.setup();
    mockedTasksApi.updateTask.mockImplementation(() => resolved({ data: {} }));
    renderTasks();

    await user.click(actionButtons(await rowFor("Write report")).edit);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit Task")).toBeInTheDocument();

    const titleInput = within(dialog).getByLabelText("Title");
    expect(titleInput).toHaveValue("Write report");
    await user.clear(titleInput);
    await user.type(titleInput, "Write final report");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(mockedTasksApi.updateTask).toHaveBeenCalledWith("t1", {
        title: "Write final report",
        description: "Quarterly numbers",
        status: TaskStatus.PENDING,
        priority: TaskPriority.HIGH,
        assignedTo: "u1",
      })
    );
    expect(await screen.findByText("Task updated")).toBeInTheDocument();
    // List is re-fetched after the update.
    await waitFor(() =>
      expect(mockedTasksApi.getTasks).toHaveBeenCalledTimes(2)
    );
  });

  it("deletes a task after confirmation", async () => {
    const user = userEvent.setup();
    mockedTasksApi.deleteTask.mockImplementation(() => resolved({ data: {} }));
    renderTasks();

    await user.click(actionButtons(await rowFor("Fix bug")).remove);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Delete Task")).toBeInTheDocument();

    mockedTasksApi.getTasks.mockImplementation(() =>
      resolved(tasksResponse([sampleTasks[0]]))
    );
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(mockedTasksApi.deleteTask).toHaveBeenCalledWith("t2")
    );
    expect(await screen.findByText("Task deleted")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Fix bug")).not.toBeInTheDocument()
    );
  });

  it("does not delete when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    renderTasks();

    await user.click(actionButtons(await rowFor("Fix bug")).remove);
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    expect(mockedTasksApi.deleteTask).not.toHaveBeenCalled();
    expect(screen.getByText("Fix bug")).toBeInTheDocument();
  });

  describe("opening the create modal from the URL", () => {
    it("opens the Add Task modal on /tasks?create=1 and removes the param", async () => {
      renderTasks("/tasks?create=1");

      const dialog = await screen.findByRole("dialog");
      expect(within(dialog).getByText("Add New Task")).toBeInTheDocument();
      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(/^\/tasks$/)
      );
      // The modal stays open after the param is removed.
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("closing the modal without saving stays on /tasks", async () => {
      const user = userEvent.setup();
      renderTasks("/tasks?create=1");

      const dialog = await screen.findByRole("dialog");
      await user.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
      expect(dialog).not.toBeInTheDocument();
      expect(screen.getByTestId("location")).toHaveTextContent(/^\/tasks$/);
      expect(mockedTasksApi.createTask).not.toHaveBeenCalled();
    });

    it("does not open the modal without the param", async () => {
      renderTasks();
      await rowFor("Write report");

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("description preview and tooltip", () => {
    const longDescription =
      "This is a very long description that keeps going. ".repeat(20).trim();

    beforeEach(() => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        resolved(
          tasksResponse([
            { ...sampleTasks[0], description: longDescription },
            { ...sampleTasks[1], description: "" },
            {
              _id: "t3",
              title: "No description",
              status: TaskStatus.PENDING,
              priority: TaskPriority.MEDIUM,
              updatedAt: "2026-01-03T00:00:00.000Z",
            },
          ])
        )
      );
    });

    it("clamps a long description to a single truncated line", async () => {
      renderTasks();
      const row = await rowFor("Write report");

      const preview = within(row).getByText(longDescription);
      expect(preview).toHaveClass("truncate", "max-w-xs");
      expect(preview).toHaveAttribute("tabindex", "0");
    });

    it("shows the full description in a scrollable tooltip on hover", async () => {
      const user = userEvent.setup();
      renderTasks();
      const row = await rowFor("Write report");

      await user.hover(within(row).getByText(longDescription));

      const tooltip = await screen.findByRole("tooltip");
      expect(tooltip).toHaveTextContent(longDescription);
      // The visible tooltip content scrolls and wraps long text.
      const content = screen
        .getAllByText(longDescription)
        .find((el) => el.classList.contains("max-h-60"));
      expect(content).toBeDefined();
      expect(content).toHaveClass(
        "max-w-sm",
        "overflow-y-auto",
        "whitespace-pre-wrap",
        "break-words"
      );
    });

    it("shows the full description in a tooltip on keyboard focus", async () => {
      renderTasks();
      const row = await rowFor("Write report");
      const preview = within(row).getByText(longDescription);

      act(() => preview.focus());

      expect(preview).toHaveFocus();
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        longDescription
      );
    });

    it("renders no description trigger when the description is empty or missing", async () => {
      renderTasks();
      const emptyRow = await rowFor("Fix bug");
      const missingRow = await rowFor("No description");

      for (const row of [emptyRow, missingRow]) {
        expect(row.querySelector("td [tabindex='0']")).toBeNull();
      }
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });

    it("still shows a short description in full", async () => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        resolved(tasksResponse(sampleTasks))
      );
      renderTasks();
      const row = await rowFor("Write report");

      expect(within(row).getByText("Quarterly numbers")).toBeVisible();
    });
  });

  describe("when the API fails", () => {
    it("shows the server's error message when loading tasks fails", async () => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        Promise.reject(apiError("Database unavailable"))
      );
      renderTasks();

      expect(
        await screen.findByText("Failed to load tasks")
      ).toBeInTheDocument();
      expect(screen.getByText("Database unavailable")).toBeInTheDocument();
      expect(screen.getByText("No tasks available")).toBeInTheDocument();
    });

    it("falls back to a generic message for non-HTTP errors", async () => {
      mockedTasksApi.getTasks.mockImplementation(() =>
        Promise.reject(new Error("Network down"))
      );
      renderTasks();

      expect(
        await screen.findByText("Could not fetch tasks")
      ).toBeInTheDocument();
    });

    it("keeps the dialog open and shows an error when creating fails", async () => {
      const user = userEvent.setup();
      mockedTasksApi.createTask.mockImplementation(() =>
        Promise.reject(apiError("Title already exists", 400))
      );
      renderTasks();
      await rowFor("Write report");

      await user.click(screen.getByRole("button", { name: /add task/i }));
      const dialog = await screen.findByRole("dialog");
      await user.type(within(dialog).getByLabelText("Title"), "Write report");
      await user.click(within(dialog).getByRole("button", { name: "Save" }));

      expect(
        await screen.findByText("Failed to create task")
      ).toBeInTheDocument();
      expect(screen.getByText("Title already exists")).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("shows an error when deleting fails", async () => {
      const user = userEvent.setup();
      mockedTasksApi.deleteTask.mockImplementation(() =>
        Promise.reject(apiError("Not allowed", 403))
      );
      renderTasks();

      await user.click(actionButtons(await rowFor("Fix bug")).remove);
      const dialog = await screen.findByRole("dialog");
      await user.click(within(dialog).getByRole("button", { name: "Delete" }));

      expect(
        await screen.findByText("Failed to delete task")
      ).toBeInTheDocument();
      expect(screen.getByText("Not allowed")).toBeInTheDocument();
      expect(screen.getByText("Fix bug")).toBeInTheDocument();
    });
  });
});
