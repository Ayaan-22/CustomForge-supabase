import { describe, expect, it } from "vitest";
import { nextSuggestion } from "@/components/forge/search-types";

describe("storefront search keyboard navigation", () => {
  it("leaves an empty list unselected", () => {
    expect(nextSuggestion(-1, 0, 1)).toBe(-1);
    expect(nextSuggestion(0, 0, -1)).toBe(-1);
  });

  it("includes the final all-results option when wrapping in either direction", () => {
    expect(nextSuggestion(-1, 4, 1)).toBe(0);
    expect(nextSuggestion(-1, 4, -1)).toBe(3);
    expect(nextSuggestion(2, 4, 1)).toBe(3);
    expect(nextSuggestion(3, 4, 1)).toBe(0);
    expect(nextSuggestion(0, 4, -1)).toBe(3);
  });

  it("recovers when the result list shrinks while typing", () => {
    expect(nextSuggestion(4, 2, 1)).toBe(0);
    expect(nextSuggestion(4, 2, -1)).toBe(1);
    expect(nextSuggestion(0, 1, 1)).toBe(0);
  });
});
