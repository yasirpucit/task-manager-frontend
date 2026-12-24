import { Notification, NotificationService } from "@/types/notification";

/**
 * MOCK notification source.
 *
 * TODO: replace with the real API (initial list) and socket (live updates)
 * once the backend supports notifications. Keep the `NotificationService`
 * shape so `NotificationProvider` does not need to change.
 *
 * This module makes no HTTP calls.
 */

// How often the mock "socket" pushes a new notification (exported for tests).
export const MOCK_NOTIFICATION_INTERVAL_MS = 60_000;

const MINUTE = 60_000;

// ISO timestamp `minutes` before now, used to spread the seed data over time.
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * MINUTE).toISOString();

// Templates the timer cycles through when it emits a new mock notification.
const MOCK_MESSAGES: Array<Pick<Notification, "title" | "message" | "link">> = [
  { title: "Task updated", message: "A task you follow changed status.", link: "/tasks" },
  { title: "New comment", message: "Someone commented on one of your tasks.", link: "/tasks" },
  { title: "Due soon", message: "One of your tasks is due tomorrow.", link: "/tasks" },
  { title: "Team update", message: "A new member joined your workspace.", link: "/users" },
];

// Module-level counter: picks the next template and keeps generated ids unique.
let mockCounter = 0;

export const notificationMock: NotificationService = {
  // Seed list shown on load: one read item and two unread ones with links.
  // Real implementation: fetch the user's notifications from the API.
  getInitial: () => [
    {
      id: "seed-1",
      title: "Welcome to Task Manager",
      message: "Notifications about your tasks will show up here.",
      createdAt: minutesAgo(60 * 24),
      read: true,
    },
    {
      id: "seed-2",
      title: "Task assigned",
      message: "You were assigned a new task.",
      createdAt: minutesAgo(45),
      read: false,
      link: "/tasks",
    },
    {
      id: "seed-3",
      title: "Dashboard ready",
      message: "Your weekly task summary is available.",
      createdAt: minutesAgo(5),
      read: false,
      link: "/dashboard",
    },
  ],

  // Simulates a live feed by emitting one unread notification per interval.
  // Real implementation: listen on the socket and call `cb` for each event.
  subscribe: (cb) => {
    const timer = setInterval(() => {
      const template = MOCK_MESSAGES[mockCounter % MOCK_MESSAGES.length];
      mockCounter += 1;
      cb({
        ...template,
        id: `mock-${Date.now()}-${mockCounter}`,
        createdAt: new Date().toISOString(),
        read: false,
      });
    }, MOCK_NOTIFICATION_INTERVAL_MS);

    // Unsubscribe: the provider calls this on unmount to stop the timer.
    return () => clearInterval(timer);
  },
};
