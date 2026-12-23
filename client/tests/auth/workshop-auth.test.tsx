import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthShell } from "@/components/forge/auth-shell";
import { PasswordStrength } from "@/components/forge/password-input";
import { isWorkshopRoute } from "@/components/forge/workshop";

describe("Workshop account access", () => {
  it("keeps the shared navigation through both email link flows", () => {
    for (const route of [
      "/login",
      "/register",
      "/verify-email",
      "/verify-email/link",
      "/forgot-password",
      "/reset-password/link",
    ]) {
      expect(isWorkshopRoute(route)).toBe(true);
    }
    expect(isWorkshopRoute("/verify-email/link/extra")).toBe(false);
    expect(isWorkshopRoute("/reset-password/link/extra")).toBe(false);
  });

  it.each([
    ["login", "hero"],
    ["register", "prebuilt"],
    ["verify", "hero"],
    ["recovery", "keyboard"],
  ] as const)("provides labeled photo controls on %s", (variant, photo) => {
    const html = renderToStaticMarkup(
      <AuthShell variant={variant} title="Account">
        <form />
      </AuthShell>,
    );
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('aria-label="Previous photo"');
    expect(html).toContain('aria-label="Next photo"');
    expect(html).toContain('data-photo="' + photo + '"');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it("announces advisory strength without echoing the password", () => {
    const password = "TestOnly!32";
    const html = renderToStaticMarkup(
      <PasswordStrength value={password} id="hints" />,
    );
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Strong");
    expect(html).toContain("optional");
    expect(html).not.toContain(password);
  });
});
