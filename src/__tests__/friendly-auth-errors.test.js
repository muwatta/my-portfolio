import { describe, expect, it } from "vitest";
import { friendlyError } from "../lib/utils";

describe("friendly authentication errors", () => {
  it("explains invalid credentials without exposing provider details", () => {
    expect(friendlyError(new Error("Invalid login credentials"))).toContain(
      "email, student number, or staff ID and password",
    );
  });

  it("explains an unconfirmed email", () => {
    expect(friendlyError(new Error("Email not confirmed"))).toContain(
      "Resend confirmation email",
    );
  });

  it("preserves the network recovery guidance", () => {
    expect(friendlyError(new Error("Failed to fetch"))).toContain(
      "internet connection",
    );
  });
});
