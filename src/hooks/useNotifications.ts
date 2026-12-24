import { useContext } from "react";

import { NotificationContext } from "@/contexts/notificationContextValue";
import { NotificationContextType } from "@/types/notification";

export const useNotifications = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider"
    );
  }
  return context;
};
