import { describe, it, expect } from "vitest";
import { getPercentageValue } from "~/utils/percentage";

describe("getPercentageValue", () => {
  it("calculates a percentage of a value", () => {
    expect(getPercentageValue(200, 50)).toBe(100);
  });

  it("returns 0 for 0 percent", () => {
    expect(getPercentageValue(200, 0)).toBe(0);
  });

  it("returns the whole value for 100 percent", () => {
    expect(getPercentageValue(37, 100)).toBe(37);
  });

  it("returns 0 when the value is 0", () => {
    expect(getPercentageValue(0, 50)).toBe(0);
  });

  it("rounds down when the fraction is below .5", () => {
    expect(getPercentageValue(10, 14)).toBe(1); // 1.4
  });

  it("rounds up when the fraction is .5 or more", () => {
    expect(getPercentageValue(10, 15)).toBe(2); // 1.5
  });
});
