import { describe, expect, it } from "vitest";

import { formatRelativeTime } from "@/utils/timeUtils";

const now = new Date("2026-06-15T12:00:00.000Z");
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe("formatRelativeTime", () => {
  it("formats recent times relative to now", () => {
    expect(formatRelativeTime(ago(10_000), now)).toBe("Just now");
    expect(formatRelativeTime(ago(5 * 60_000), now)).toBe("5m ago");
    expect(formatRelativeTime(ago(3 * 3_600_000), now)).toBe("3h ago");
    expect(formatRelativeTime(ago(2 * 86_400_000), now)).toBe("2d ago");
  });

  it("falls back to a date for older times and empty text for invalid input", () => {
    const old = ago(30 * 86_400_000);
    expect(formatRelativeTime(old, now)).toBe(new Date(old).toLocaleDateString());
    expect(formatRelativeTime("not a date", now)).toBe("");
  });
});
