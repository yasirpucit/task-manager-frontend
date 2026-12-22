// Inactivity auto-logout settings. Change the values here only.

/** Log the user out after this long without activity (30 minutes). */
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

/** Show the "you will be logged out" warning after this long (28 minutes). */
export const INACTIVITY_WARNING_MS = 28 * 60 * 1000;

/** Window events that count as user activity. */
export const INACTIVITY_ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
] as const;

/** Router state reason passed to /login after an automatic logout. */
export const INACTIVITY_LOGOUT_REASON = "inactivity";
