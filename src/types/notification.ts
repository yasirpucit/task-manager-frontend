/** A single in-app notification shown in the Navbar bell. */
export interface Notification {
  id: string;
  title: string;
  message: string;
  createdAt: string; // ISO date string
  read: boolean;
  link?: string; // Internal route, e.g. "/tasks"
}

/**
 * Contract for a notification data source. `notificationMock` implements it
 * today; the real API + socket client should implement the same shape so
 * `NotificationProvider` needs no changes.
 */
export interface NotificationService {
  /** Notifications available when the app starts. */
  getInitial: () => Notification[];
  /** Calls `cb` for every new notification. Returns an unsubscribe function. */
  subscribe: (cb: (notification: Notification) => void) => () => void;
}

/** Value exposed by `NotificationProvider` through `useNotifications`. */
export interface NotificationContextType {
  notifications: Notification[]; // newest first
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  dismiss: (id: string) => void;
}
