import { describe, expect, it } from "vitest";

import { getGreeting } from "@/utils/greetingUtils";

// Local time, so results match the user's clock regardless of TZ.
const at = (hours: number, minutes = 0) =>
  new Date(2026, 0, 15, hours, minutes);

describe("getGreeting", () => {
  it.each([
    [4, 59, "Good evening, Alice"],
    [5, 0, "Good morning, Alice"],
    [11, 59, "Good morning, Alice"],
    [12, 0, "Good afternoon, Alice"],
    [16, 59, "Good afternoon, Alice"],
    [17, 0, "Good evening, Alice"],
    [23, 59, "Good evening, Alice"],
    [0, 0, "Good evening, Alice"],
  ])("at %i:%i returns %s", (hours, minutes, expected) => {
    expect(getGreeting(at(hours, minutes), "Alice")).toBe(expected);
  });

  it("omits the name when it is missing", () => {
    expect(getGreeting(at(9), undefined)).toBe("Good morning");
    expect(getGreeting(at(14))).toBe("Good afternoon");
    expect(getGreeting(at(20))).toBe("Good evening");
  });

  it("omits the name when it is empty or blank", () => {
    expect(getGreeting(at(9), "")).toBe("Good morning");
    expect(getGreeting(at(9), "   ")).toBe("Good morning");
  });

  it("defaults to the current time", () => {
    expect(getGreeting()).toMatch(/^Good (morning|afternoon|evening)$/);
  });
});
