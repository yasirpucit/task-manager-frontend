import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Landing from "@/pages/Landing";
import { PublicRoute } from "@/components/PublicRoute";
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

// Mirrors the "/" route setup in App.tsx.
const renderAt = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Route>
        <Route path="/dashboard" element={<p>Dashboard page</p>} />
      </Routes>
    </MemoryRouter>
  );

const scrollIntoView = vi.fn();

describe("Landing page", () => {
  beforeEach(() => {
    mockAuth();
    scrollIntoView.mockReset();
    // jsdom does not implement scrollIntoView.
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    document.title = "";
  });

  it("renders for logged-out visitors with one h1 and the section headings", () => {
    renderAt();

    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Organize your team's tasks in one place");
    expect(screen.getByRole("heading", { level: 2, name: "Features" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "How it works" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Ready to get organized?" })
    ).toBeInTheDocument();
  });

  it("shows the six feature cards and three steps", () => {
    renderAt();

    const features = screen.getByRole("region", { name: "Features" });
    expect(within(features).getAllByRole("heading", { level: 3 })).toHaveLength(6);

    const steps = screen.getByRole("region", { name: "How it works" });
    const stepHeadings = within(steps).getAllByRole("heading", { level: 3 });
    expect(stepHeadings.map((h) => h.textContent)).toEqual([
      "Log in",
      "Create and assign tasks",
      "Track progress on the dashboard",
    ]);
  });

  it("shows the status flow", () => {
    renderAt();

    const flow = screen.getByRole("region", { name: "The task lifecycle" });
    const items = within(flow).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "Pending",
      "In progress",
      "Completed",
    ]);
  });

  it("redirects logged-in users to the dashboard", () => {
    mockAuth({ user: sampleUser });
    renderAt();

    expect(screen.getByText("Dashboard page")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("navigates to the login route from every Log in link", async () => {
    const user = userEvent.setup();
    renderAt();

    const loginLinks = screen.getAllByRole("link", { name: "Log in" });
    expect(loginLinks.length).toBeGreaterThanOrEqual(2);
    loginLinks.forEach((link) => expect(link).toHaveAttribute("href", "/login"));

    await user.click(loginLinks[0]);
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("navigates to the login route from Get started", async () => {
    const user = userEvent.setup();
    renderAt();

    await user.click(screen.getByRole("link", { name: "Get started" }));
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });

  it("scrolls to Features from See features", async () => {
    const user = userEvent.setup();
    renderAt();

    await user.click(screen.getByRole("button", { name: "See features" }));
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth" })
    );
    expect(scrollIntoView.mock.instances[0]).toBe(document.getElementById("features"));
  });

  it("shows the current year in the footer", () => {
    renderAt();

    const footer = screen.getByRole("contentinfo");
    expect(
      within(footer).getByText(`© ${new Date().getFullYear()} TaskManager`)
    ).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Features" })).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "How it works" })).toBeInTheDocument();
  });

  it("sets the document title", () => {
    renderAt();

    expect(document.title).toBe("TaskManager – Organize your team's work");
  });

  it("toggles the mobile menu with the keyboard", async () => {
    const user = userEvent.setup();
    renderAt();

    const menuButton = screen.getByRole("button", { name: "Open menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("navigation", { name: "Mobile" })).not.toBeInTheDocument();

    menuButton.focus();
    await user.keyboard("{Enter}");

    const closeButton = screen.getByRole("button", { name: "Close menu" });
    expect(closeButton).toHaveAttribute("aria-expanded", "true");
    const mobileNav = screen.getByRole("navigation", { name: "Mobile" });
    expect(within(mobileNav).getByRole("link", { name: "Features" })).toBeInTheDocument();
    expect(within(mobileNav).getByRole("link", { name: "How it works" })).toBeInTheDocument();

    await user.click(within(mobileNav).getByRole("link", { name: "How it works" }));
    expect(scrollIntoView).toHaveBeenCalled();
    expect(screen.queryByRole("navigation", { name: "Mobile" })).not.toBeInTheDocument();
  });
});
