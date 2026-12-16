import { describe, it, expect } from "vitest";
import { createTaskCommentSchema } from "~~/server/validation/task-comments.schema";

describe("createTaskCommentSchema", () => {
  it("accepts a normal comment", () => {
    const result = createTaskCommentSchema.safeParse({ content: "Looks good" });

    expect(result.success).toBe(true);
  });

  it("rejects a missing content field", () => {
    const result = createTaskCommentSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("rejects an empty comment", () => {
    const result = createTaskCommentSchema.safeParse({ content: "" });

    expect(result.success).toBe(false);
  });

  it("rejects a comment made only of spaces", () => {
    const result = createTaskCommentSchema.safeParse({ content: "     " });

    expect(result.success).toBe(false);
  });

  it("removes spaces around the comment", () => {
    const result = createTaskCommentSchema.safeParse({ content: "  hello  " });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.content).toBe("hello");
    }
  });

  it("accepts a comment of exactly 2000 characters", () => {
    const result = createTaskCommentSchema.safeParse({
      content: "a".repeat(2000),
    });

    expect(result.success).toBe(true);
  });

  it("rejects a comment longer than 2000 characters", () => {
    const result = createTaskCommentSchema.safeParse({
      content: "a".repeat(2001),
    });

    expect(result.success).toBe(false);
  });

  it("does not count surrounding spaces toward the limit", () => {
    const result = createTaskCommentSchema.safeParse({
      content: `  ${"a".repeat(2000)}  `,
    });

    expect(result.success).toBe(true);
  });

  it("returns the custom message for an empty comment", () => {
    const result = createTaskCommentSchema.safeParse({ content: "   " });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Comment cannot be empty");
    }
  });
});
