import { describe, expect, it } from "vitest";
import { friendlyError } from "../lib/utils";

describe("friendly error guidance", () => {
  it("explains how to recover from an unspecified failure", () => {
    expect(friendlyError(new Error("Unexpected provider failure"))).toContain(
      "Check your connection and try again",
    );
  });

  it("does not expose long provider error payloads", () => {
    expect(
      friendlyError(new Error("x".repeat(200)), "Please reload and try again."),
    ).toBe("Please reload and try again.");
  });
});
