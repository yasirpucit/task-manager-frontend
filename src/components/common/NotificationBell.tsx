import { useState } from "react";
import { Bell, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useNotifications } from "@/hooks/useNotifications";
import { Notification } from "@/types/notification";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/utils/timeUtils";

// Badge text: the exact count up to 9, then "9+" so the badge stays small.
const formatBadge = (count: number) => (count > 9 ? "9+" : String(count));

/**
 * Navbar bell button with an unread-count badge. Opens a popover listing
 * notifications (newest first) with mark-read, mark-all-read and dismiss
 * actions. Data comes from `NotificationProvider`.
 */
export const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, dismiss } =
    useNotifications();
  // Popover is controlled so it can be closed after an item is selected.
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  // Clicking an item marks it read, closes the popover and follows its link.
  const handleSelect = (notification: Notification) => {
    markAsRead(notification.id);
    setOpen(false);
    if (notification.link) {
      navigate(notification.link);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {/* Badge is hidden entirely when nothing is unread. */}
          {unreadCount > 0 && (
            <Badge
              data-testid="notification-badge"
              className="absolute -top-1 -right-1 h-5 min-w-5 justify-center px-1 text-[10px] leading-none"
            >
              {formatBadge(unreadCount)}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold">Notifications</h3>
          <Button
            variant="ghost"
            size="sm"
            className="h-auto px-2 py-1 text-xs"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            Mark all as read
          </Button>
        </div>

        {/* Empty state, otherwise a scrollable list capped at max-h-80. */}
        {notifications.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No notifications
          </p>
        ) : (
          <ScrollArea className="[&>[data-radix-scroll-area-viewport]]:max-h-80">
            <ul className="divide-y" aria-label="Notification list">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={cn(
                    "flex items-start gap-2 px-4 py-3",
                    !notification.read && "bg-muted/60"
                  )}
                >
                  {/* Decorative unread dot; screen readers get the sr-only "Unread" text instead. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      notification.read ? "bg-transparent" : "bg-primary"
                    )}
                  />
                  {/* Main clickable area: title, message and relative time. */}
                  <button
                    type="button"
                    className="min-w-0 flex-1 rounded-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => handleSelect(notification)}
                  >
                    {!notification.read && (
                      <span className="sr-only">Unread: </span>
                    )}
                    <span
                      className={cn(
                        "block text-sm",
                        notification.read
                          ? "font-normal text-muted-foreground"
                          : "font-semibold text-foreground"
                      )}
                    >
                      {notification.title}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {notification.message}
                    </span>
                    <time
                      dateTime={notification.createdAt}
                      className="mt-1 block text-xs text-muted-foreground"
                    >
                      {formatRelativeTime(notification.createdAt)}
                    </time>
                  </button>
                  {/* Icon-only dismiss button, labelled with the item's title. */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    aria-label={`Dismiss notification: ${notification.title}`}
                    onClick={() => dismiss(notification.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
};
