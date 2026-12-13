import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NotFound from "@/pages/NotFound";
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

const mockAuth = (overrides: Partial<AuthContextType> = {}) => {
  mockedUseAuth.mockReturnValue({
    user: null,
    isLoading: false,
    login: vi.fn(),
    signup: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  });
};

const renderAt = (path = "/does-not-exist") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<p>Home page</p>} />
        <Route path="/dashboard" element={<p>Dashboard page</p>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>
  );

describe("NotFound page", () => {
  beforeEach(() => {
    mockAuth();
  });

  it("renders the 404, heading and description", () => {
    renderAt();

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Page not found" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("The page you're looking for doesn't exist or has been moved.")
    ).toBeInTheDocument();
  });

  it("sends logged-in users to the dashboard", async () => {
    mockAuth({ user: sampleUser });
    const user = userEvent.setup();
    renderAt();

    const link = screen.getByRole("link", { name: "Go to dashboard" });
    expect(link).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("link", { name: "Go to home" })).not.toBeInTheDocument();

    await user.click(link);
    expect(screen.getByText("Dashboard page")).toBeInTheDocument();
  });

  it("sends logged-out users home", async () => {
    const user = userEvent.setup();
    renderAt();

    const link = screen.getByRole("link", { name: "Go to home" });
    expect(link).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Go to dashboard" })).not.toBeInTheDocument();

    await user.click(link);
    expect(screen.getByText("Home page")).toBeInTheDocument();
  });

  it("does not show a button while auth is loading", () => {
    mockAuth({ isLoading: true });
    renderAt();

    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
