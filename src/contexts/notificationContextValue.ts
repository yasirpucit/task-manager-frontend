import { createContext } from "react";

import { NotificationContextType } from "@/types/notification";

// Context object kept in its own file, apart from the provider component, so
// React Fast Refresh keeps working. `undefined` means "no provider above",
// which `useNotifications` turns into a clear error.
export const NotificationContext = createContext<
  NotificationContextType | undefined
>(undefined);
