export interface Notification {
  id: string;
  title: string;
  message: string;
  createdAt: string; // ISO date string
  read: boolean;
  link?: string; // Internal route, e.g. "/tasks"
}

export interface NotificationService {
  /** Notifications available when the app starts. */
  getInitial: () => Notification[];
  /** Calls `cb` for every new notification. Returns an unsubscribe function. */
  subscribe: (cb: (notification: Notification) => void) => () => void;
}

export interface NotificationContextType {
  notifications: Notification[]; // newest first
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  dismiss: (id: string) => void;
}
