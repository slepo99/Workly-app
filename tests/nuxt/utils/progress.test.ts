import { describe, it, expect } from "vitest";
import { getProgressColor } from "~/utils/progress";

describe("getProgressColor", () => {
  it.each([
    [0, "error"],
    [19, "error"],
    [20, "warning"],
    [39, "warning"],
    [40, "info"],
    [59, "info"],
    [60, "success"],
    [100, "success"],
  ])("returns the right color for %i%%", (percent, expected) => {
    expect(getProgressColor(percent)).toBe(expected);
  });
});
