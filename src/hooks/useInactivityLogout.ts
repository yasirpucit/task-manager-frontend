import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import {
  INACTIVITY_ACTIVITY_EVENTS,
  INACTIVITY_LOGOUT_REASON,
  INACTIVITY_TIMEOUT_MS,
  INACTIVITY_WARNING_MS,
} from "@/constants/inactivity";

interface InactivityLogoutState {
  showWarning: boolean;
  stayLoggedIn: () => void;
}

/**
 * Logs the user out after INACTIVITY_TIMEOUT_MS without activity and
 * raises a warning at INACTIVITY_WARNING_MS. Only runs while a user is
 * logged in.
 */
export const useInactivityLogout = (): InactivityLogoutState => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isLoggedIn = Boolean(user);

  const [showWarning, setShowWarning] = useState(false);

  // Refs keep the latest callbacks without re-running the timer effect.
  const logoutRef = useRef(logout);
  const navigateRef = useRef(navigate);
  logoutRef.current = logout;
  navigateRef.current = navigate;

  const warningTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningOpen = useRef(false);

  const clearTimers = useCallback(() => {
    if (warningTimer.current !== null) {
      clearTimeout(warningTimer.current);
      warningTimer.current = null;
    }
    if (logoutTimer.current !== null) {
      clearTimeout(logoutTimer.current);
      logoutTimer.current = null;
    }
  }, []);

  const startTimers = useCallback(() => {
    clearTimers();
    warningOpen.current = false;
    setShowWarning(false);

    warningTimer.current = setTimeout(() => {
      warningOpen.current = true;
      setShowWarning(true);
    }, INACTIVITY_WARNING_MS);

    logoutTimer.current = setTimeout(() => {
      clearTimers();
      warningOpen.current = false;
      setShowWarning(false);
      logoutRef.current();
      navigateRef.current("/login", {
        replace: true,
        state: { reason: INACTIVITY_LOGOUT_REASON },
      });
    }, INACTIVITY_TIMEOUT_MS);
  }, [clearTimers]);

  useEffect(() => {
    if (!isLoggedIn) {
      return undefined;
    }

    const handleActivity = () => {
      // While the warning is open, only "Stay logged in" resets the timer.
      if (warningOpen.current) return;
      startTimers();
    };

    startTimers();
    INACTIVITY_ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, handleActivity, {
        passive: true,
        capture: event === "scroll",
      });
    });

    return () => {
      INACTIVITY_ACTIVITY_EVENTS.forEach((event) => {
        window.removeEventListener(event, handleActivity, {
          capture: event === "scroll",
        });
      });
      clearTimers();
      warningOpen.current = false;
      setShowWarning(false);
    };
  }, [isLoggedIn, startTimers, clearTimers]);

  const stayLoggedIn = useCallback(() => {
    if (!isLoggedIn) return;
    startTimers();
  }, [isLoggedIn, startTimers]);

  return { showWarning, stayLoggedIn };
};
