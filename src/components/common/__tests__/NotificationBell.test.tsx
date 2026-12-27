import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NotificationBell } from "@/components/common/NotificationBell";
import { NotificationProvider } from "@/contexts/NotificationContext";
import {
  MOCK_NOTIFICATION_INTERVAL_MS,
  notificationMock,
} from "@/api/notificationMock";
import { Notification, NotificationService } from "@/types/notification";

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

const makeNotification = (
  overrides: Partial<Notification> = {}
): Notification => ({
  id: "n1",
  title: "Task assigned",
  message: "You were assigned a task.",
  createdAt: minutesAgo(10),
  read: false,
  ...overrides,
});

const createService = (initial: Notification[]) => {
  let listener: ((n: Notification) => void) | null = null;
  const unsubscribe = vi.fn(() => {
    listener = null;
  });
  const service: NotificationService = {
    getInitial: () => initial,
    subscribe: (cb) => {
      listener = cb;
      return unsubscribe;
    },
  };
  return {
    service,
    unsubscribe,
    emit: (n: Notification) => act(() => listener?.(n)),
  };
};

const renderBell = (service: NotificationService) =>
  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <NotificationProvider service={service}>
        <NotificationBell />
        <Routes>
          <Route path="/dashboard" element={<p>Dashboard page</p>} />
          <Route path="/tasks" element={<p>Tasks page</p>} />
        </Routes>
      </NotificationProvider>
    </MemoryRouter>
  );

const bell = () => screen.getByRole("button", { name: "Notifications" });
const badge = () => screen.queryByTestId("notification-badge");

const openDropdown = async () => {
  const user = userEvent.setup();
  await user.click(bell());
  return user;
};

const itemButtons = () =>
  within(screen.getByRole("list", { name: "Notification list" }))
    .getAllByRole("button")
    .filter((b) => !b.getAttribute("aria-label")?.startsWith("Dismiss"));

describe("NotificationBell", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the unread count badge, caps it at 9+ and hides it at 0", () => {
    const { unmount } = renderBell(
      createService([
        makeNotification({ id: "a" }),
        makeNotification({ id: "b" }),
        makeNotification({ id: "c", read: true }),
      ]).service
    );
    expect(bell()).toBeInTheDocument();
    expect(badge()).toHaveTextContent(/^2$/);
    unmount();

    const many = Array.from({ length: 12 }, (_, i) =>
      makeNotification({ id: `m${i}` })
    );
    const second = renderBell(createService(many).service);
    expect(badge()).toHaveTextContent(/^9\+$/);
    second.unmount();

    renderBell(createService([makeNotification({ read: true })]).service);
    expect(bell()).toBeInTheDocument();
    expect(badge()).not.toBeInTheDocument();
  });

  it("opens a dropdown listing notifications newest first with title, message and time", async () => {
    renderBell(
      createService([
        makeNotification({
          id: "old",
          title: "Older one",
          message: "Old message",
          createdAt: minutesAgo(120),
          read: true,
        }),
        makeNotification({
          id: "new",
          title: "Newer one",
          message: "New message",
          createdAt: minutesAgo(5),
        }),
      ]).service
    );

    await openDropdown();

    const items = itemButtons();
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Newer one");
    expect(items[0]).toHaveTextContent("New message");
    expect(items[0]).toHaveTextContent("5m ago");
    expect(items[1]).toHaveTextContent("Older one");
    expect(items[1]).toHaveTextContent("Old message");
    expect(items[1]).toHaveTextContent("2h ago");

    // Unread items are marked distinctly from read ones.
    expect(items[0]).toHaveTextContent(/^Unread:/);
    expect(items[1]).not.toHaveTextContent(/Unread:/);
  });

  it("marks a notification read on click and navigates to its link", async () => {
    renderBell(
      createService([
        makeNotification({ id: "a", title: "Go to tasks", link: "/tasks" }),
        makeNotification({ id: "b", title: "Other", createdAt: minutesAgo(30) }),
      ]).service
    );
    expect(badge()).toHaveTextContent(/^2$/);
    expect(screen.getByText("Dashboard page")).toBeInTheDocument();

    const user = await openDropdown();
    await user.click(screen.getByRole("button", { name: /^Unread: Go to tasks/ }));

    expect(badge()).toHaveTextContent(/^1$/);
    expect(screen.getByText("Tasks page")).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Notification list" })
    ).not.toBeInTheDocument();
  });

  it("marks all as read and disables the button when nothing is unread", async () => {
    renderBell(
      createService([
        makeNotification({ id: "a" }),
        makeNotification({ id: "b" }),
      ]).service
    );

    const user = await openDropdown();
    const markAll = screen.getByRole("button", { name: "Mark all as read" });
    expect(markAll).toBeEnabled();

    await user.click(markAll);

    expect(badge()).not.toBeInTheDocument();
    expect(markAll).toBeDisabled();
    itemButtons().forEach((item) =>
      expect(item).not.toHaveTextContent(/Unread:/)
    );
  });

  it("dismisses a notification", async () => {
    renderBell(
      createService([
        makeNotification({ id: "a", title: "Keep me" }),
        makeNotification({ id: "b", title: "Remove me" }),
      ]).service
    );

    const user = await openDropdown();
    await user.click(
      screen.getByRole("button", { name: "Dismiss notification: Remove me" })
    );

    expect(screen.queryByText("Remove me")).not.toBeInTheDocument();
    expect(screen.getByText("Keep me")).toBeInTheDocument();
    expect(badge()).toHaveTextContent(/^1$/);
  });

  it("shows 'No notifications' when the list is empty", async () => {
    renderBell(createService([]).service);

    await openDropdown();

    expect(screen.getByText("No notifications")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Mark all as read" })
    ).toBeDisabled();
  });

  it("adds a pushed notification to the top and increments the badge", async () => {
    const { service, emit, unsubscribe } = createService([
      makeNotification({ id: "a" }),
    ]);
    const { unmount } = renderBell(service);
    expect(badge()).toHaveTextContent(/^1$/);

    emit(
      makeNotification({
        id: "live",
        title: "Live one",
        createdAt: new Date().toISOString(),
      })
    );
    expect(badge()).toHaveTextContent(/^2$/);

    await openDropdown();
    expect(itemButtons()[0]).toHaveTextContent("Live one");

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("the mock source adds a new unread notification on its timer and cleans up on unmount", () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(globalThis, "clearInterval");

    const { unmount } = renderBell(notificationMock);
    const initialUnread = notificationMock
      .getInitial()
      .filter((n) => !n.read).length;
    expect(badge()).toHaveTextContent(String(initialUnread));

    act(() => {
      vi.advanceTimersByTime(MOCK_NOTIFICATION_INTERVAL_MS);
    });
    expect(badge()).toHaveTextContent(String(initialUnread + 1));

    unmount();
    expect(clearSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    clearSpy.mockRestore();
  });
});
