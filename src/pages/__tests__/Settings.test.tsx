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
  createdAt: "2026-01-01T00:00:00.000Z",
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

  it("has exactly one h1", () => {
    renderSettings();

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Settings");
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
