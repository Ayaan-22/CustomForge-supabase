import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PagePending, PendingRows } from "@/components/forge/pending";
import { failureKind, Recovery } from "@/components/forge/recovery";
import { pendingView } from "@/components/forge/route-loading";
import { workshopShell } from "@/components/forge/workshop";
import { RequestError } from "@/lib/query-result";
import { PaymentAccess } from "@/components/forge/payment-experience";

vi.mock("next/navigation", () => ({ usePathname: () => "/orders/123" }));

describe("Storefront loading and recovery", () => {
  it.each([
    ["/", "home"],
    ["/search", "catalog"],
    ["/products/abc", "product"],
    ["/cart", "cart"],
    ["/checkout", "checkout"],
    ["/orders", "orders"],
    ["/orders/123", "order"],
    ["/orders/123/payment", "payment"],
    ["/pc-builder", "builder"],
    ["/compare", "compare"],
    ["/wishlist", "wishlist"],
    ["/profile/security", "account"],
    ["/reset-password/private", "access"],
  ])("keeps the right loading layout at %s", (path, expected) => {
    const view = pendingView(path);
    expect(view).toBe(expected);
    const html = renderToStaticMarkup(<PagePending view={view} />);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('role="status"');
    expect(html).not.toContain("private");
    expect(html).not.toContain("Still loading.");
  });
  it("keeps the storefront header and footer on unknown pages", () => {
    expect(workshopShell("/no-such-page")).toBe(true);
    expect(workshopShell("/payment-methods/new")).toBe(false);
    const html = renderToStaticMarkup(<Recovery kind="lost" />);
    expect(html).toContain('href="/products"');
    expect(html).toContain('href="/"');
    expect(html).toContain("Off the map.");
  });
  it("keeps a return path when a session ends", () => {
    const html = renderToStaticMarkup(
      <Recovery kind="session" loginReturn="/checkout" />,
    );
    expect(html).toContain('href="/login?redirect=%2Fcheckout"');
    expect(html).toContain('href="/cart"');
  });
  it("offers both available routes for a removed listing", () => {
    const html = renderToStaticMarkup(<Recovery kind="missing" />);
    expect(html).toContain('href="/wishlist"');
    expect(html).toContain('href="/products"');
  });
  it.each([
    [401, "session"],
    [403, "forbidden"],
    [408, "timeout"],
    [504, "timeout"],
    [500, "server"],
    [503, "down"],
    [502, "unavailable"],
  ] as const)(
    "classifies %i without exposing backend details",
    (status, expected) => {
      const kind = failureKind(new RequestError("private error", status));
      expect(kind).toBe(expected);
      const html = renderToStaticMarkup(<Recovery kind={kind} />);
      expect(html).toContain('role="alert"');
      expect(html).not.toContain("private error");
    },
  );
  it("distinguishes a paused request from an expired fetch budget", () => {
    expect(failureKind(null, true)).toBe("offline");
    expect(
      failureKind(new RequestError("The request timed out. Please retry.", 0)),
    ).toBe("timeout");
    expect(failureKind(new RequestError("Connection failed", 0))).toBe(
      "unavailable",
    );
  });
  it("uses a compact placeholder for only the requested rows", () => {
    const html = renderToStaticMarkup(
      <PendingRows count={2} label="Loading orders" />,
    );
    expect(html.match(/forge-ghost-line/g)).toHaveLength(2);
    expect(html).toContain("Loading orders");
  });
  it("keeps Stripe return verification separate from taking another payment", () => {
    const refresh = vi.fn();
    const html = renderToStaticMarkup(
      <PaymentAccess
        loading={false}
        orderId="abc"
        unconfirmed
        checking={false}
        refresh={refresh}
      />,
    );
    expect(html).toContain("Check payment status");
    expect(html).not.toContain("Payment confirmed.");
    expect(html).not.toContain("Continue to Stripe");
    expect(refresh).not.toHaveBeenCalled();
  });
});
