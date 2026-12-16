import { describe, it, expect } from "vitest";
import { getProjectsRange } from "~/utils/projectsRange";

// PROJECTS_PAGINATION.LIMIT is 12.
// With the "create project" card the first page has room for only 11 projects.
describe("getProjectsRange", () => {
  describe("with the create card", () => {
    it("first page shows 11 projects", () => {
      expect(getProjectsRange(1, true)).toEqual({ offset: 0, limit: 11 });
    });

    it("second page starts after those 11 projects", () => {
      expect(getProjectsRange(2, true)).toEqual({ offset: 11, limit: 12 });
    });

    it("third page continues in steps of 12", () => {
      expect(getProjectsRange(3, true)).toEqual({ offset: 23, limit: 12 });
    });
  });

  describe("without the create card", () => {
    it("first page shows 12 projects", () => {
      expect(getProjectsRange(1, false)).toEqual({ offset: 0, limit: 12 });
    });

    it("second page starts at 12", () => {
      expect(getProjectsRange(2, false)).toEqual({ offset: 12, limit: 12 });
    });

    it("third page starts at 24", () => {
      expect(getProjectsRange(3, false)).toEqual({ offset: 24, limit: 12 });
    });
  });

  it("treats page 0 like the first page", () => {
    expect(getProjectsRange(0, true)).toEqual({ offset: 0, limit: 11 });
  });
});
