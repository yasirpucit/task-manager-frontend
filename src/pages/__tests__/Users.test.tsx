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
