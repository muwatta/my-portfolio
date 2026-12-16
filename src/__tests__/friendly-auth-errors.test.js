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

  it("explains how to recover from a missing CAPTCHA token", () => {
    expect(
      friendlyError(
        new Error("captcha protection: request disallowed (no captcha_token found)"),
      ),
    ).toContain("verify the Turnstile site-key configuration");
  });

  it("preserves the network recovery guidance", () => {
    expect(friendlyError(new Error("Failed to fetch"))).toContain(
      "internet connection",
    );
  });
});
