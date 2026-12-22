import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Login from "@/pages/Login";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/useAuth";
import { AuthContextType } from "@/types/auth";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);
const login = vi.fn();

const mockAuth = (overrides: Partial<AuthContextType> = {}) => {
  mockedUseAuth.mockReturnValue({
    user: null,
    isLoading: false,
    login,
    signup: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  });
};

const renderLogin = () =>
  render(
    <ThemeProvider attribute="class">
      <MemoryRouter>
        <Login />
        <Toaster />
      </MemoryRouter>
    </ThemeProvider>,
  );

const VALID_EMAIL = "alice@example.com";
const VALID_PASSWORD = "Passw0rd!";

describe("Login page", () => {
  beforeEach(() => {
    login.mockReset();
    mockAuth();
  });

  it("renders the heading, fields and submit button", () => {
    renderLogin();

    expect(
      screen.getByRole("heading", { level: 1, name: "Welcome back" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sign in to your account to continue"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign In" })).toBeInTheDocument();
  });

  it("has exactly one h1", () => {
    renderLogin();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows the brand name and tagline", () => {
    renderLogin();
    expect(screen.getByText("TaskManager")).toBeInTheDocument();
    expect(
      screen.getByText("Organize your team's work in one place"),
    ).toBeInTheDocument();
  });

  it("calls login with the email and password on submit", async () => {
    login.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), VALID_EMAIL);
    await user.type(screen.getByLabelText("Password"), VALID_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith(VALID_EMAIL, VALID_PASSWORD),
    );
  });

  it("submits with Enter from the password field", async () => {
    login.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), VALID_EMAIL);
    await user.type(
      screen.getByLabelText("Password"),
      `${VALID_PASSWORD}{Enter}`,
    );

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith(VALID_EMAIL, VALID_PASSWORD),
    );
  });

  it("shows a destructive toast when login fails", async () => {
    login.mockRejectedValue(new Error("nope"));
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), VALID_EMAIL);
    await user.type(screen.getByLabelText("Password"), VALID_PASSWORD);
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(await screen.findByText("Login failed")).toBeInTheDocument();
  });

  it("does not call login when the input is invalid", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText("Email"), VALID_EMAIL);
    await user.type(screen.getByLabelText("Password"), "weakpassword");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(await screen.findByText("Invalid input")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("shows 'Signing in...' while loading", () => {
    mockAuth({ isLoading: true });
    renderLogin();
    expect(screen.getByRole("button", { name: "Signing in..." })).toBeDisabled();
  });

  it("links to the signup page", () => {
    renderLogin();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/signup",
    );
  });

  it("toggles password visibility with an accessible button", async () => {
    const user = userEvent.setup();
    renderLogin();

    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("tabs through email, password, show/hide, submit, then signup", async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.tab();
    expect(screen.getByLabelText("Email")).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Password")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Show password" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Sign In" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveFocus();
  });

  it("shows the inactivity message when redirected after an automatic logout", () => {
    render(
      <ThemeProvider attribute="class">
        <MemoryRouter
          initialEntries={[
            { pathname: "/login", state: { reason: "inactivity" } },
          ]}
        >
          <Login />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "You were logged out due to inactivity.",
    );
  });

  it("does not show the inactivity message on a normal visit", () => {
    renderLogin();
    expect(
      screen.queryByText("You were logged out due to inactivity."),
    ).not.toBeInTheDocument();
  });

  it("clears the inactivity reason from history so it does not show again", () => {
    let currentState: unknown = "unset";
    const StateProbe = () => {
      currentState = useLocation().state;
      return null;
    };
    render(
      <ThemeProvider attribute="class">
        <MemoryRouter
          initialEntries={[
            { pathname: "/login", state: { reason: "inactivity" } },
          ]}
        >
          <Login />
          <StateProbe />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(
      screen.getByText("You were logged out due to inactivity."),
    ).toBeInTheDocument();
    expect(currentState).toBeNull();
  });

  it("shows the decorative photo in the brand panel under the overlay and text", () => {
    const { container } = renderLogin();

    const img = container.querySelector('img[src="/login_page.jpg"]');
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("aria-hidden", "true");
    expect(img).toHaveClass(
      "absolute",
      "inset-0",
      "h-full",
      "w-full",
      "object-cover",
    );

    // The panel stays hidden below lg.
    const panel = img?.parentElement;
    expect(panel).toHaveClass("hidden", "lg:flex");

    // The primary-colour gradient is gone; the dark bottom overlay remains
    // and comes after the image so it renders on top.
    expect(panel?.querySelector(".from-primary")).toBeNull();
    const overlay = panel?.querySelector(".from-black\\/70");
    expect(overlay).not.toBeNull();
    expect(
      img?.compareDocumentPosition(overlay as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Brand text is still rendered inside the panel.
    expect(panel).toHaveTextContent("TaskManager");
    expect(panel).toHaveTextContent("Organize your team's work in one place");
  });
});
