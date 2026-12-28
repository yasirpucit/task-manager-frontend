import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Settings from "@/pages/Settings";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/useAuth";
import { UserRole, UserStatus } from "@/constants/enum";
import { AuthContextType } from "@/types/auth";
import { User } from "@/types/user";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

const sampleUser: User = {
  _id: "u1",
  name: "Alice Johnson",
  email: "alice@example.com",
  role: UserRole.ADMIN,
  status: UserStatus.ACTIVE,
  // Midday UTC so the formatted date is the same in every test timezone.
  createdAt: "2026-01-15T12:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const logout = vi.fn();

const mockAuth = (overrides: Partial<AuthContextType> = {}) => {
  mockedUseAuth.mockReturnValue({
    user: sampleUser,
    isLoading: false,
    login: vi.fn(),
    signup: vi.fn(),
    logout,
    ...overrides,
  });
};

const renderSettings = () =>
  render(
    <>
      <Settings />
      <Toaster />
    </>
  );

describe("Settings page", () => {
  beforeEach(() => {
    logout.mockReset();
    mockAuth();
  });

  it("renders the account details from user data", () => {
    renderSettings();

    expect(screen.getByText("AJ")).toBeInTheDocument();
    expect(screen.getAllByText("Alice Johnson").length).toBeGreaterThan(0);
    expect(screen.getAllByText("alice@example.com").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Admin").length).toBeGreaterThan(0);
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("Role")).toBeInTheDocument();
  });

  it("renders all five account detail cards", () => {
    renderSettings();

    for (const label of ["Name", "Email", "Role", "Status", "Member since"]) {
      const term = screen.getByText(label);
      expect(term.tagName).toBe("DT");
      expect(term.nextElementSibling?.tagName).toBe("DD");
    }
  });

  it("shows an Active status badge for an active user", () => {
    renderSettings();

    const active = screen.getAllByText("Active");
    expect(active.length).toBe(2);
    expect(active.some((el) => el.className.includes("bg-success"))).toBe(true);
    expect(screen.queryByText("Inactive")).not.toBeInTheDocument();
  });

  it("shows an Inactive status badge for an inactive user", () => {
    mockAuth({ user: { ...sampleUser, status: UserStatus.INACTIVE } });
    renderSettings();

    const inactive = screen.getAllByText("Inactive");
    expect(inactive.length).toBe(2);
    expect(inactive.some((el) => el.className.includes("bg-success"))).toBe(
      false
    );
    expect(screen.queryByText("Active")).not.toBeInTheDocument();
  });

  it("shows the formatted member-since date", () => {
    renderSettings();

    const term = screen.getByText("Member since");
    expect(term.nextElementSibling).toHaveTextContent("January 15, 2026");
  });

  it("shows a dash for an invalid createdAt", () => {
    mockAuth({ user: { ...sampleUser, createdAt: "not-a-date" } });
    renderSettings();

    const term = screen.getByText("Member since");
    expect(term.nextElementSibling).toHaveTextContent("—");
    expect(screen.queryByText(/invalid date/i)).not.toBeInTheDocument();
  });

  it("shows a dash for a missing createdAt", () => {
    mockAuth({ user: { ...sampleUser, createdAt: undefined } });
    renderSettings();

    const term = screen.getByText("Member since");
    expect(term.nextElementSibling).toHaveTextContent("—");
  });

  it("shows dashes and hides the copy button when values are missing", () => {
    mockAuth({
      user: { ...sampleUser, name: "", email: "", status: undefined },
    });
    renderSettings();

    expect(screen.getByText("Name").nextElementSibling).toHaveTextContent("—");
    expect(screen.getByText("Email").nextElementSibling).toHaveTextContent(
      "—"
    );
    expect(screen.getByText("Status").nextElementSibling).toHaveTextContent(
      "—"
    );
    expect(
      screen.queryByRole("button", { name: "Copy email" })
    ).not.toBeInTheDocument();
  });

  it("never renders a password", () => {
    const userWithPassword = {
      ...sampleUser,
      password: "super-secret",
    } as User;
    mockAuth({ user: userWithPassword });
    renderSettings();

    expect(screen.queryByText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByText("super-secret")).not.toBeInTheDocument();
  });

  it("has exactly one h1", () => {
    renderSettings();

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Settings");
  });

  it("shows the updated subtitle", () => {
    renderSettings();

    expect(
      screen.getByText("Manage your account and preferences"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Manage your account settings"),
    ).not.toBeInTheDocument();
  });

  it("shows skeletons while the user is loading", () => {
    mockAuth({ user: null, isLoading: true });
    renderSettings();

    expect(
      screen.getByRole("status", { name: "Loading account details" })
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    expect(screen.queryByText("Name")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copy email" })
    ).not.toBeInTheDocument();
  });

  it("copies the email and shows a confirmation", async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(writeText).toHaveBeenCalledWith("alice@example.com");
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("shows an error when copying fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied")
    );
    renderSettings();

    await user.click(screen.getByRole("button", { name: "Copy email" }));

    expect(
      await screen.findByText("Could not copy email")
    ).toBeInTheDocument();
  });

  it("asks for confirmation before logging out", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: /log out/i }));
    const dialog = await screen.findByRole("dialog");
    expect(logout).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Log out" }));

    expect(logout).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });

  it("keeps the user logged in when cancelling", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: /log out/i }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    expect(logout).not.toHaveBeenCalled();
  });

  it("closes the dialog with Escape without logging out", async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByRole("button", { name: /log out/i }));
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    expect(logout).not.toHaveBeenCalled();
  });
});
