import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Users from "@/pages/Users";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { userApi } from "@/api/userApi";
import { UserRole, UserStatus } from "@/constants/enum";
import { User } from "@/types/user";

// Replace the API module so no test ever reaches the backend.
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

const mockedUserApi = vi.mocked(userApi);

const sampleUsers: User[] = [
  {
    _id: "u1",
    name: "Alice",
    email: "alice@example.com",
    role: UserRole.ADMIN,
    status: UserStatus.ACTIVE,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    _id: "u2",
    name: "Bob",
    email: "bob@example.com",
    role: UserRole.USER,
    status: UserStatus.ACTIVE,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

// axiosClient's response interceptor unwraps response.data, so the API
// functions resolve to the response body: { data: {...} }.
const usersResponse = (users: User[]) => ({
  data: {
    users,
    pagination: {
      skip: 0,
      limit: 10,
      total: users.length,
      totalPages: 1,
      page: 1,
    },
  },
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const resolved = (value: unknown) => Promise.resolve(value as any);

const renderUsers = () =>
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={["/users"]}>
        <Users />
        <Toaster />
      </MemoryRouter>
    </TooltipProvider>,
  );

const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);

// userEvent.setup() installs its own clipboard stub, so stub after it.
const stubClipboard = (writeText: unknown) => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: writeText === undefined ? undefined : { writeText },
  });
};

describe("Users page: header", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUserApi.getAllPaginated.mockReturnValue(
      resolved(usersResponse(sampleUsers)),
    );
  });

  it("shows the 'Manage Your Users' subtitle under the unchanged heading", async () => {
    renderUsers();

    expect(
      screen.getByRole("heading", { level: 1, name: "Users" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Manage Your Users")).toBeInTheDocument();
    expect(
      screen.queryByText("Manage team members and permissions"),
    ).not.toBeInTheDocument();
    // Let the initial fetch settle before the test ends.
    expect(await screen.findByText("alice@example.com")).toBeInTheDocument();
  });
});

describe("Users page: Add User tooltip", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUserApi.getAllPaginated.mockReturnValue(
      resolved(usersResponse(sampleUsers)),
    );
  });

  it("shows 'Create a new user' above the button on hover", async () => {
    const user = userEvent.setup();
    renderUsers();
    await screen.findByText("alice@example.com");

    const button = screen.getByRole("button", { name: "Add User" });
    await user.hover(button);

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Create a new user");
    // Radix marks the rendered side on the content wrapper.
    expect(
      screen.getAllByText("Create a new user")[0].closest("[data-side]"),
    ).toHaveAttribute("data-side", "top");
    expect(button).toHaveAccessibleName("Add User");
  });

  it("shows the tooltip when the Add User button gets keyboard focus", async () => {
    renderUsers();
    await screen.findByText("alice@example.com");

    const button = screen.getByRole("button", { name: "Add User" });
    button.focus();

    expect(button).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Create a new user",
    );
  });

  it("still opens the Add New User dialog on click", async () => {
    const user = userEvent.setup();
    renderUsers();
    await screen.findByText("alice@example.com");

    await user.click(screen.getByRole("button", { name: "Add User" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Add New User")).toBeInTheDocument();
  });

  it("keeps the Add User button disabled while users are loading", async () => {
    mockedUserApi.getAllPaginated.mockImplementation(
      () => new Promise(() => {}),
    );
    renderUsers();

    expect(await screen.findByText("Loading...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add User" })).toBeDisabled();
  });

  it("does not add a trigger or tooltip to the Edit dialog", async () => {
    const user = userEvent.setup();
    renderUsers();
    const row = (await screen.findByText("alice@example.com")).closest("tr");
    expect(row).not.toBeNull();
    const buttons = within(row as HTMLElement).getAllByRole("button");
    // Row actions: copy email, edit, delete.
    await user.click(buttons[1]);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Edit User")).toBeInTheDocument();
    // The page behind the open dialog is aria-hidden, so include hidden nodes.
    expect(
      screen.getAllByRole("button", { name: "Add User", hidden: true }),
    ).toHaveLength(1);
    expect(
      within(dialog).queryByRole("button", { name: "Add User" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Create a new user")).not.toBeInTheDocument();
  });
});

describe("Users page: copy email", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUserApi.getAllPaginated.mockReturnValue(
      resolved(usersResponse(sampleUsers)),
    );
  });

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, "clipboard", originalClipboard);
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (navigator as any).clipboard;
    }
  });

  it("renders a copy button next to each user's email", async () => {
    renderUsers();

    for (const user of sampleUsers) {
      const emailCell = await screen.findByText(user.email);
      const row = emailCell.closest("tr");
      expect(row).not.toBeNull();
      expect(
        within(row as HTMLElement).getByRole("button", {
          name: `Copy email for ${user.email}`,
        }),
      ).toBeInTheDocument();
    }
  });

  it("copies the row's email and shows a success toast", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard(writeText);
    renderUsers();

    await user.click(
      await screen.findByRole("button", {
        name: "Copy email for bob@example.com",
      }),
    );

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith("bob@example.com");
    expect(await screen.findByText("Email copied")).toBeInTheDocument();
    // No other row action (edit dialog / delete confirm) is triggered.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows an error toast when the clipboard write rejects", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    stubClipboard(writeText);
    renderUsers();

    await user.click(
      await screen.findByRole("button", {
        name: "Copy email for alice@example.com",
      }),
    );

    expect(writeText).toHaveBeenCalledWith("alice@example.com");
    expect(await screen.findByText("Could not copy email")).toBeInTheDocument();
    expect(screen.queryByText("denied")).not.toBeInTheDocument();
    expect(screen.queryByText("Email copied")).not.toBeInTheDocument();
  });

  it("shows an error toast when the clipboard API is unavailable", async () => {
    const user = userEvent.setup();
    stubClipboard(undefined);
    renderUsers();

    await user.click(
      await screen.findByRole("button", {
        name: "Copy email for alice@example.com",
      }),
    );

    expect(await screen.findByText("Could not copy email")).toBeInTheDocument();
  });
});

describe("Users page: total count badge", () => {
  const pagedResponse = (users: User[], total: number, skip = 0) => ({
    data: {
      users,
      pagination: {
        skip,
        limit: 10,
        total,
        totalPages: Math.ceil(total / 10),
        page: Math.floor(skip / 10) + 1,
      },
    },
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the overall total from the API beside the heading", async () => {
    mockedUserApi.getAllPaginated.mockReturnValue(
      resolved(pagedResponse(sampleUsers, 12)),
    );
    renderUsers();

    const badge = await screen.findByText("Total: 12");
    expect(badge).toHaveClass(
      "inline-flex",
      "items-center",
      "whitespace-nowrap",
      "rounded-full",
      "bg-purple-100",
      "px-2.5",
      "py-0.5",
      "text-xs",
      "font-medium",
      "text-purple-700",
      "dark:bg-purple-500/20",
      "dark:text-purple-300",
    );
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).not.toContainElement(badge);
    expect(badge.parentElement).toBe(heading.parentElement);
    expect(badge.parentElement).toHaveClass("flex", "items-center", "gap-3");
  });

  it("keeps the heading's accessible name as 'Users'", async () => {
    mockedUserApi.getAllPaginated.mockReturnValue(
      resolved(pagedResponse(sampleUsers, 2)),
    );
    renderUsers();

    expect(await screen.findByText("Total: 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Users" }),
    ).toBeInTheDocument();
  });

  it("does not show the count while loading", async () => {
    mockedUserApi.getAllPaginated.mockImplementation(
      () => new Promise(() => {}),
    );
    renderUsers();

    expect(await screen.findByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByText(/Total/)).not.toBeInTheDocument();
  });

  it("does not show the count when there are no users", async () => {
    mockedUserApi.getAllPaginated.mockReturnValue(
      resolved(pagedResponse([], 0)),
    );
    renderUsers();

    await screen.findByText("No users available");
    expect(screen.queryByText(/Total/)).not.toBeInTheDocument();
  });

  it("does not show the count when loading fails", async () => {
    mockedUserApi.getAllPaginated.mockRejectedValue(new Error("boom"));
    renderUsers();

    await screen.findByText("Failed to fetch users");
    expect(screen.queryByText(/^Total:/)).not.toBeInTheDocument();
  });

  it("keeps the overall total after changing page", async () => {
    const user = userEvent.setup();
    const pageTwoUser: User = {
      ...sampleUsers[0],
      _id: "u11",
      name: "Kim",
      email: "kim@example.com",
    };
    mockedUserApi.getAllPaginated.mockImplementation((skip?: number) =>
      resolved(
        skip === 10
          ? pagedResponse([pageTwoUser], 11, 10)
          : pagedResponse(sampleUsers, 11),
      ),
    );
    renderUsers();

    expect(await screen.findByText("Total: 11")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "2" }));

    expect(await screen.findByText("kim@example.com")).toBeInTheDocument();
    expect(screen.getByText("Total: 11")).toBeInTheDocument();
    expect(mockedUserApi.getAllPaginated).toHaveBeenLastCalledWith(10, 10);
  });

  it("updates the total after a user is deleted", async () => {
    const user = userEvent.setup();
    mockedUserApi.getAllPaginated
      .mockReturnValueOnce(resolved(pagedResponse(sampleUsers, 12)))
      .mockReturnValue(resolved(pagedResponse([sampleUsers[1]], 11)));
    mockedUserApi.delete.mockReturnValue(resolved({ data: null }));
    renderUsers();

    expect(await screen.findByText("Total: 12")).toBeInTheDocument();
    const row = screen.getByText("alice@example.com").closest("tr");
    expect(row).not.toBeNull();
    const buttons = within(row as HTMLElement).getAllByRole("button");
    // Row actions: copy email, edit, delete (last).
    await user.click(buttons[buttons.length - 1]);
    await user.click(await screen.findByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Total: 11")).toBeInTheDocument();
    expect(mockedUserApi.delete).toHaveBeenCalledWith("u1");
  });
});
