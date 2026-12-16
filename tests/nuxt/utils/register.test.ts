import { describe, it, expect } from "vitest";
import { firstLetterToUpperCase } from "~/utils/register";

describe("firstLetterToUpperCase", () => {
  it("capitalizes a single word", () => {
    expect(firstLetterToUpperCase("john")).toBe("John");
  });

  it("capitalizes every word", () => {
    expect(firstLetterToUpperCase("john ronald doe")).toBe("John Ronald Doe");
  });

  it("returns an empty string for an empty string", () => {
    expect(firstLetterToUpperCase("")).toBe("");
  });

  it("does not change the other letters", () => {
    expect(firstLetterToUpperCase("mcDonald")).toBe("McDonald");
  });

  it("keeps double spaces between words", () => {
    expect(firstLetterToUpperCase("a  b")).toBe("A  B");
  });
});
