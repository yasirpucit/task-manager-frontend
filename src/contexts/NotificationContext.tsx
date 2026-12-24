import React, { useCallback, useEffect, useMemo, useState } from "react";

import { notificationMock } from "@/api/notificationMock";
import { Notification, NotificationService } from "@/types/notification";

import { NotificationContext } from "./notificationContextValue";

export const MAX_NOTIFICATIONS = 20;

const newestFirst = (a: Notification, b: Notification) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

interface NotificationProviderProps {
  children: React.ReactNode;
  /** Notification source. Defaults to the mock until the backend exists. */
  service?: NotificationService;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
  service = notificationMock,
}) => {
  const [items, setItems] = useState<Notification[]>([]);

  useEffect(() => {
    setItems(service.getInitial().slice(0, MAX_NOTIFICATIONS));
    const unsubscribe = service.subscribe((incoming) => {
      setItems((prev) =>
        [incoming, ...prev.filter((n) => n.id !== incoming.id)]
          .sort(newestFirst)
          .slice(0, MAX_NOTIFICATIONS)
      );
    });
    return unsubscribe;
  }, [service]);

  const notifications = useMemo(() => [...items].sort(newestFirst), [items]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.read).length,
    [items]
  );

  const markAsRead = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id && !n.read ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setItems((prev) =>
      prev.some((n) => !n.read) ? prev.map((n) => ({ ...n, read: true })) : prev
    );
  }, []);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
  }, []);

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
