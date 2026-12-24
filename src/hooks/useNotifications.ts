import { useContext } from "react";

import { NotificationContext } from "@/contexts/notificationContextValue";
import { NotificationContextType } from "@/types/notification";

/**
 * Returns the notification list, unread count and actions. Must be called
 * inside `NotificationProvider`; throws otherwise so misuse fails loudly.
 */
export const useNotifications = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider"
    );
  }
  return context;
};
