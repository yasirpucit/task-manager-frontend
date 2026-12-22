import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InactivityGuard } from "@/components/InactivityGuard";
import { useAuth } from "@/hooks/useAuth";
import { UserRole, UserStatus } from "@/constants/enum";
import {
  INACTIVITY_ACTIVITY_EVENTS,
  INACTIVITY_TIMEOUT_MS,
  INACTIVITY_WARNING_MS,
} from "@/constants/inactivity";
import { AuthContextType } from "@/types/auth";
import { User } from "@/types/user";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const logout = vi.fn();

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
    logout,
    ...overrides,
  });
};

const LocationProbe = () => {
  const location = useLocation();
  const reason = (location.state as { reason?: string } | null)?.reason;
  return (
    <div data-testid="location">
      {location.pathname}|{reason ?? ""}
    </div>
  );
};

const renderGuard = () =>
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <InactivityGuard />
      <Routes>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

const WARNING_TEXT = "You will be logged out in 2 minutes due to inactivity";

describe("InactivityGuard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    logout.mockReset();
    mockAuth();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("uses 28 and 30 minutes from the constants file", () => {
    expect(INACTIVITY_WARNING_MS).toBe(28 * 60 * 1000);
    expect(INACTIVITY_TIMEOUT_MS).toBe(30 * 60 * 1000);
  });

  it("shows the warning at 28 minutes but not at 27:59", () => {
    renderGuard();

    advance(INACTIVITY_WARNING_MS - 1000);
    expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();

    advance(1000);
    expect(screen.getByText(WARNING_TEXT)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Stay logged in" }),
    ).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it("logs out at 30 minutes and goes to /login with the inactivity reason", () => {
    renderGuard();

    advance(INACTIVITY_TIMEOUT_MS - 1);
    expect(logout).not.toHaveBeenCalled();

    advance(1);
    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/login|inactivity",
    );
  });

  it.each(["keydown", "mousemove"] as const)(
    "%s activity resets the timer",
    (eventName) => {
      renderGuard();

      advance(20 * 60 * 1000);
      fireEvent[eventName === "keydown" ? "keyDown" : "mouseMove"](window);

      // 28 minutes from the start: no warning, because activity reset it.
      advance(8 * 60 * 1000);
      expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();

      // 30 minutes from the start: still logged in.
      advance(2 * 60 * 1000);
      expect(logout).not.toHaveBeenCalled();

      // 28 minutes after the activity: warning appears.
      advance(18 * 60 * 1000);
      expect(screen.getByText(WARNING_TEXT)).toBeInTheDocument();
    },
  );

  it("activity does not dismiss the open warning", () => {
    renderGuard();

    advance(INACTIVITY_WARNING_MS);
    fireEvent.mouseMove(window);
    fireEvent.keyDown(window);

    expect(screen.getByText(WARNING_TEXT)).toBeInTheDocument();
    advance(INACTIVITY_TIMEOUT_MS - INACTIVITY_WARNING_MS);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("'Stay logged in' closes the dialog and resets the timer", () => {
    renderGuard();

    advance(INACTIVITY_WARNING_MS);
    fireEvent.click(screen.getByRole("button", { name: "Stay logged in" }));
    expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();

    // 30 minutes from the start: no logout.
    advance(INACTIVITY_TIMEOUT_MS - INACTIVITY_WARNING_MS);
    expect(logout).not.toHaveBeenCalled();
    expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();

    // Another full 28 minutes after the click: warning again.
    advance(INACTIVITY_WARNING_MS - (INACTIVITY_TIMEOUT_MS - INACTIVITY_WARNING_MS));
    expect(screen.getByText(WARNING_TEXT)).toBeInTheDocument();
  });

  it("does nothing and registers no listeners when logged out", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    mockAuth({ user: null });
    renderGuard();

    const activityCalls = addSpy.mock.calls.filter(([type]) =>
      (INACTIVITY_ACTIVITY_EVENTS as readonly string[]).includes(type),
    );
    expect(activityCalls).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);

    advance(INACTIVITY_TIMEOUT_MS * 2);
    expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it("removes listeners and timers on unmount", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderGuard();

    for (const event of INACTIVITY_ACTIVITY_EVENTS) {
      expect(addSpy).toHaveBeenCalledWith(
        event,
        expect.any(Function),
        expect.anything(),
      );
    }

    unmount();

    for (const event of INACTIVITY_ACTIVITY_EVENTS) {
      const added = addSpy.mock.calls.find(([type]) => type === event);
      expect(removeSpy).toHaveBeenCalledWith(
        event,
        added?.[1],
        expect.anything(),
      );
    }
    expect(vi.getTimerCount()).toBe(0);

    advance(INACTIVITY_TIMEOUT_MS * 2);
    expect(logout).not.toHaveBeenCalled();
  });

  it("clears timers on logout and does not duplicate them on re-login", () => {
    const { rerender } = renderGuard();
    expect(vi.getTimerCount()).toBe(2);

    mockAuth({ user: null });
    rerender(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <InactivityGuard />
      </MemoryRouter>,
    );
    expect(vi.getTimerCount()).toBe(0);

    mockAuth();
    rerender(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <InactivityGuard />
      </MemoryRouter>,
    );
    // Re-render with a new user object reference: still only two timers.
    mockAuth({ user: { ...sampleUser } });
    rerender(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <InactivityGuard />
      </MemoryRouter>,
    );
    expect(vi.getTimerCount()).toBe(2);

    advance(INACTIVITY_TIMEOUT_MS);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("writes no logs, tokens or user data to the console", () => {
    localStorage.setItem("accessToken", "secret-token");
    const quiet = (["log", "info", "debug"] as const).map((m) =>
      vi.spyOn(console, m),
    );
    // React Router may emit its own future-flag warnings; just make sure
    // nothing sensitive is written.
    const noisy = (["warn", "error"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    renderGuard();
    advance(INACTIVITY_WARNING_MS);
    advance(INACTIVITY_TIMEOUT_MS - INACTIVITY_WARNING_MS);

    for (const spy of quiet) {
      expect(spy).not.toHaveBeenCalled();
    }
    const written = noisy
      .flatMap((spy) => spy.mock.calls.flat())
      .map(String)
      .join(" ");
    expect(written).not.toContain("secret-token");
    expect(written).not.toContain(sampleUser.email);
    expect(written).not.toContain(sampleUser.name);
    localStorage.removeItem("accessToken");
  });
});
