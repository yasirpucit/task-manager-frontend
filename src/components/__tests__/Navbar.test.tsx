import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Navbar } from "@/components/Navbar";
import { NotificationProvider } from "@/contexts/NotificationContext";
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
    user: sampleUser,
    isLoading: false,
    login: vi.fn(),
    signup: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  });
};

const setLocalHour = (hours: number) => {
  vi.setSystemTime(new Date(2026, 0, 15, hours, 0));
};

const renderNavbar = () =>
  render(
    <ThemeProvider attribute="class" defaultTheme="light">
      <MemoryRouter>
        <NotificationProvider>
          <Navbar sidebarCollapsed={false} />
        </NotificationProvider>
      </MemoryRouter>
    </ThemeProvider>
  );

const heading = () => screen.getByRole("heading", { level: 2 });

describe("Navbar greeting", () => {
  beforeEach(() => {
    // Only fake Date so React and Radix timers keep working.
    vi.useFakeTimers({ toFake: ["Date"] });
    mockAuth();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("says good morning in the morning", () => {
    setLocalHour(8);
    renderNavbar();
    expect(heading()).toHaveTextContent(/^Good morning, Alice Johnson$/);
  });

  it("says good afternoon in the afternoon", () => {
    setLocalHour(13);
    renderNavbar();
    expect(heading()).toHaveTextContent(/^Good afternoon, Alice Johnson$/);
  });

  it("says good evening in the evening and at night", () => {
    setLocalHour(19);
    const { unmount } = renderNavbar();
    expect(heading()).toHaveTextContent(/^Good evening, Alice Johnson$/);
    unmount();

    setLocalHour(2);
    renderNavbar();
    expect(heading()).toHaveTextContent(/^Good evening, Alice Johnson$/);
  });

  it("shows the greeting without a name when the user is not loaded", () => {
    mockAuth({ user: null, isLoading: true });
    setLocalHour(8);
    renderNavbar();
    expect(heading()).toHaveTextContent(/^Good morning$/);
    expect(heading()).not.toHaveTextContent("undefined");
  });
});
