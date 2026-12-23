import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Order } from "@/lib/types";
import { AccountOrder } from "@/components/forge/account-order";
import { isWorkshopRoute } from "@/components/forge/workshop";
import Dashboard from "@/app/profile/page";

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    user: { id: "guest", name: "First account", email: "first@example.test" },
    isEmailVerified: false,
  }),
}));

const order: Order = {
  id: "cf123456-1234",
  userId: "example",
  items: [{ productId: "1", name: "Keyboard", quantity: 2, price: 40 }],
  total: 80,
  isPaid: true,
  status: "shipped",
  createdAt: "2026-12-16",
};
describe("Workshop account pages", () => {
  it("uses storefront navigation for the dashboard and all account sections", () => {
    for (const path of [
      "/profile",
      "/profile/edit",
      "/profile/change-password",
      "/profile/security",
      "/orders",
      "/addresses",
      "/payment-methods",
    ])
      expect(isWorkshopRoute(path)).toBe(true);
    expect(isWorkshopRoute("/profile/unrelated")).toBe(false);
  });
  it("offers verification without mounting protected shopping queries", () => {
    const markup = renderToStaticMarkup(<Dashboard />);
    expect(markup).toContain('href="/verify-email"');
    expect(markup).toContain('href="/profile/edit"');
    expect(markup).not.toContain("Latest order");
  });
  it("uses recorded item and order data and never invents a delivery date", () => {
    const markup = renderToStaticMarkup(<AccountOrder order={order} />);
    expect(markup).toContain('href="/orders/cf123456-1234"');
    expect(markup).toContain('data-step="2"');
    expect(markup).toContain("Keyboard");
    expect(markup).toContain("$80");
    expect(markup).not.toContain("Estimated delivery");
  });
  it.each([
    "cancelled",
    "returned",
    "refunded",
    "payment_review",
    "delivered",
  ] as const)("does not show an active shipment for %s", (status) => {
    const markup = renderToStaticMarkup(
      <AccountOrder order={{ ...order, status }} />,
    );
    expect(markup).not.toContain("Order progress");
  });
  it("shows payment review instead of inferred progress for an unresolved payment", () => {
    const markup = renderToStaticMarkup(
      <AccountOrder
        order={{
          ...order,
          status: "paid",
          paymentResult: { reconciliationRequired: true },
        }}
      />,
    );
    expect(markup).toContain("Payment needs review");
    expect(markup).not.toContain("Order progress");
  });
});
