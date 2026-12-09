import { describe, expect, it } from "vitest";
import {
  getInvitationAuthRedirect,
  getSafeCallbackUrl,
} from "@/lib/auth/redirects";

describe("invitation authentication redirects", () => {
  it("sends an existing account to login and keeps the invite callback", () => {
    const redirectUrl = getInvitationAuthRedirect("invite-token", "user@example.com", true);
    const url = new URL(redirectUrl, "https://flowgrid.invalid");

    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("callbackUrl")).toBe("/invite/invite-token");
    expect(url.searchParams.has("email")).toBe(false);
  });

  it("sends a new account to registration with the invite callback and email", () => {
    const redirectUrl = getInvitationAuthRedirect("invite-token", "user@example.com", false);
    const url = new URL(redirectUrl, "https://flowgrid.invalid");

    expect(url.pathname).toBe("/register");
    expect(url.searchParams.get("callbackUrl")).toBe("/invite/invite-token");
    expect(url.searchParams.get("email")).toBe("user@example.com");
  });
});

describe("safe callback URLs", () => {
  it("accepts local callback paths", () => {
    expect(getSafeCallbackUrl("/invite/invite-token")).toBe("/invite/invite-token");
  });

  it("rejects absolute and protocol-relative URLs", () => {
    expect(getSafeCallbackUrl("https://example.com")).toBeUndefined();
    expect(getSafeCallbackUrl("//example.com")).toBeUndefined();
  });
});
