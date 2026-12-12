import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "@/components/common/ThemeToggle";
import Settings from "@/pages/Settings";
import { useAuth } from "@/hooks/useAuth";
import { UserRole, UserStatus } from "@/constants/enum";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

type MediaListener = (event: MediaQueryListEvent) => void;

const originalMatchMedia = window.matchMedia;

// Controllable prefers-color-scheme mock.
const mockSystemTheme = (prefersDark: boolean) => {
  const listeners = new Set<MediaListener>();
  const state = { matches: prefersDark };
  window.matchMedia = vi.fn((query: string) => {
    const mql = {
      get matches() {
        return state.matches;
      },
      media: query,
      onchange: null,
      addListener: (cb: MediaListener) => listeners.add(cb),
      removeListener: (cb: MediaListener) => listeners.delete(cb),
      addEventListener: (_: string, cb: MediaListener) => listeners.add(cb),
      removeEventListener: (_: string, cb: MediaListener) =>
        listeners.delete(cb),
      dispatchEvent: () => false,
    };
    return mql as unknown as MediaQueryList;
  });
  return {
    setPrefersDark: (value: boolean) => {
      state.matches = value;
      listeners.forEach((cb) =>
        cb({ matches: value } as unknown as MediaQueryListEvent)
      );
    },
  };
};

const renderWithTheme = (ui: React.ReactNode) =>
  render(
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      {ui}
    </ThemeProvider>
  );

const html = () => document.documentElement;

const chooseFromMenu = async (
  user: ReturnType<typeof userEvent.setup>,
  label: string
) => {
  await user.click(screen.getByRole("button", { name: "Toggle theme" }));
  await user.click(await screen.findByRole("menuitemradio", { name: label }));
};

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    html().className = "";
    html().removeAttribute("style");
    mockSystemTheme(false);
    mockedUseAuth.mockReturnValue({
      user: {
        _id: "u1",
        name: "Alice Johnson",
        email: "alice@example.com",
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      isLoading: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("adds the dark class when Dark is chosen and removes it for Light", async () => {
    const user = userEvent.setup();
    renderWithTheme(<ThemeToggle />);

    await chooseFromMenu(user, "Dark");
    await waitFor(() => expect(html()).toHaveClass("dark"));
    expect(localStorage.getItem("theme")).toBe("dark");

    await chooseFromMenu(user, "Light");
    await waitFor(() => expect(html()).not.toHaveClass("dark"));
    expect(html()).toHaveClass("light");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("marks the current choice in the menu", async () => {
    const user = userEvent.setup();
    renderWithTheme(<ThemeToggle />);

    await chooseFromMenu(user, "Dark");
    await user.click(screen.getByRole("button", { name: "Toggle theme" }));

    expect(
      await screen.findByRole("menuitemradio", { name: "Dark" })
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("menuitemradio", { name: "Light" })
    ).toHaveAttribute("aria-checked", "false");
  });

  it("restores the saved theme after a reload", async () => {
    localStorage.setItem("theme", "dark");
    const user = userEvent.setup();
    renderWithTheme(<ThemeToggle />);

    await waitFor(() => expect(html()).toHaveClass("dark"));

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));
    expect(
      await screen.findByRole("menuitemradio", { name: "Dark" })
    ).toHaveAttribute("aria-checked", "true");
  });

  it("follows the operating system setting when System is chosen", async () => {
    const media = mockSystemTheme(true);
    renderWithTheme(<ThemeToggle />);

    await waitFor(() => expect(html()).toHaveClass("dark"));

    act(() => media.setPrefersDark(false));
    await waitFor(() => expect(html()).not.toHaveClass("dark"));

    act(() => media.setPrefersDark(true));
    await waitFor(() => expect(html()).toHaveClass("dark"));
  });

  it("keeps the header menu and the Settings Appearance options in sync", async () => {
    const user = userEvent.setup();
    renderWithTheme(
      <>
        <ThemeToggle />
        <Settings />
      </>
    );

    expect(await screen.findByRole("radio", { name: "System" })).toBeChecked();

    await chooseFromMenu(user, "Dark");
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked()
    );
    expect(screen.getByRole("radio", { name: "System" })).not.toBeChecked();

    await user.click(screen.getByRole("radio", { name: "Light" }));
    await waitFor(() => expect(html()).not.toHaveClass("dark"));
    expect(localStorage.getItem("theme")).toBe("light");

    await user.click(screen.getByRole("button", { name: "Toggle theme" }));
    expect(
      await screen.findByRole("menuitemradio", { name: "Light" })
    ).toHaveAttribute("aria-checked", "true");
  });
});
