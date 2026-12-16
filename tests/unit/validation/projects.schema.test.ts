import { describe, it, expect } from "vitest";
import {
  createProjectSchema,
  updateProjectSchema,
} from "~~/server/validation/projects.schema";

describe("createProjectSchema", () => {
  it("accepts a project with only a name", () => {
    const result = createProjectSchema.safeParse({ name: "Website redesign" });

    expect(result.success).toBe(true);
  });

  it("accepts a project with all fields", () => {
    const result = createProjectSchema.safeParse({
      name: "Website redesign",
      description: "New landing page",
      status: "active",
      image: "https://example.com/logo.png",
    });

    expect(result.success).toBe(true);
  });

  it("rejects a project without a name", () => {
    const result = createProjectSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("rejects an empty name", () => {
    const result = createProjectSchema.safeParse({ name: "" });

    expect(result.success).toBe(false);
  });

  it("accepts a name of exactly 150 characters", () => {
    const result = createProjectSchema.safeParse({ name: "a".repeat(150) });

    expect(result.success).toBe(true);
  });

  it("rejects a name longer than 150 characters", () => {
    const result = createProjectSchema.safeParse({ name: "a".repeat(151) });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown status", () => {
    const result = createProjectSchema.safeParse({
      name: "Project",
      status: "archived",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an image that is not a URL", () => {
    const result = createProjectSchema.safeParse({
      name: "Project",
      image: "not-a-url",
    });

    expect(result.success).toBe(false);
  });

  it("accepts null as image", () => {
    const result = createProjectSchema.safeParse({
      name: "Project",
      image: null,
    });

    expect(result.success).toBe(true);
  });

  it("removes unknown fields from the result", () => {
    const result = createProjectSchema.safeParse({
      name: "Project",
      hacker: "yes",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data).toEqual({ name: "Project" });
    }
  });
});

describe("updateProjectSchema", () => {
  it("accepts a partial update", () => {
    const result = updateProjectSchema.safeParse({ status: "completed" });

    expect(result.success).toBe(true);
  });

  it("accepts an empty object", () => {
    const result = updateProjectSchema.safeParse({});

    expect(result.success).toBe(true);
  });

  it("still validates the fields that were provided", () => {
    const result = updateProjectSchema.safeParse({ name: "" });

    expect(result.success).toBe(false);
  });
});
