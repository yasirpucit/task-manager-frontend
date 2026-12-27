import React, { useCallback, useEffect, useMemo, useState } from "react";

import { notificationMock } from "@/api/notificationMock";
import { Notification, NotificationService } from "@/types/notification";

import { NotificationContext } from "./notificationContextValue";

// Upper bound on stored notifications so the mock timer can't grow the list forever.
export const MAX_NOTIFICATIONS = 20;

// Sort comparator: most recent `createdAt` first.
const newestFirst = (a: Notification, b: Notification) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

interface NotificationProviderProps {
  children: React.ReactNode;
  /** Notification source. Defaults to the mock until the backend exists. */
  service?: NotificationService;
}

/**
 * Holds notification state for the signed-in area and exposes read/dismiss
 * actions through `useNotifications`. State lives in memory only, so it
 * resets on reload. The data source is injectable (`service`) so tests can
 * pass a stub and the mock can later be swapped for the real API and socket.
 */
export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
  service = notificationMock,
}) => {
  const [items, setItems] = useState<Notification[]>([]);

  // Load the initial list, then subscribe to live updates. The returned
  // unsubscribe runs on unmount (or when `service` changes) to stop the feed.
  useEffect(() => {
    setItems(service.getInitial().slice(0, MAX_NOTIFICATIONS));
    const unsubscribe = service.subscribe((incoming) => {
      // Prepend the new item (replacing any with the same id), keep the list
      // ordered and trim it to the cap.
      setItems((prev) =>
        [incoming, ...prev.filter((n) => n.id !== incoming.id)]
          .sort(newestFirst)
          .slice(0, MAX_NOTIFICATIONS)
      );
    });
    return unsubscribe;
  }, [service]);

  // Derived values, recomputed only when the list changes.
  const notifications = useMemo(() => [...items].sort(newestFirst), [items]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.read).length,
    [items]
  );

  // Marks one notification as read; no-op if it is already read or missing.
  const markAsRead = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id && !n.read ? { ...n, read: true } : n))
    );
  }, []);

  // Marks every notification as read. Keeps the same array when nothing is
  // unread to avoid a needless re-render.
  const markAllAsRead = useCallback(() => {
    setItems((prev) =>
      prev.some((n) => !n.read) ? prev.map((n) => ({ ...n, read: true })) : prev
    );
  }, []);

  // Removes a notification from the list entirely.
  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Memoised so consumers re-render only when something they use changes.
  const value = useMemo(
    () => ({ notifications, unreadCount, markAsRead, markAllAsRead, dismiss }),
    [notifications, unreadCount, markAsRead, markAllAsRead, dismiss]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
