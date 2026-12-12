import { describe, it, expect } from "vitest";
import { isTaskSort } from '../../../server/constants/taskSort'

describe("isTaskSort", () => {
  it("returns true for a valid sort field", () => {
    expect(isTaskSort("title")).toBe(true);
  });

  it("returns false for an unknown field", () => {
    expect(isTaskSort("password")).toBe(false);
  });
});

