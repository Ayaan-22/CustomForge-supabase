import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaymentExperience } from "@/components/forge/payment-experience";
import { paymentCountdown } from "@/lib/payment-presentation";
import type { Order } from "@/lib/types";

const order: Order = {
  id: "cf7b4e21-1234",
  userId: "owner",
  paymentMethod: "stripe",
  isPaid: false,
  status: "pending",
  items: [{ productId: "part", name: "Keyboard", quantity: 2, price: 100 }],
  subtotal: 200,
  discount: 10,
  shipping: 0,
  tax: 0,
  total: 190,
};
function render(
  returned: "success" | "canceled",
  changes: Partial<Order> = {},
) {
  const client = new QueryClient();
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <PaymentExperience
        order={{ ...order, ...changes }}
        returned={returned}
        checking={false}
        refresh={async () => {}}
      />
    </QueryClientProvider>,
  );
  client.clear();
  return html;
}
describe("Stripe return screens", () => {
  it("waits for settlement without offering another payment on a success redirect", () => {
    const html = render("success");
    expect(html).toContain("Confirming your payment");
    expect(html).not.toContain("Order confirmed.");
    expect(html).not.toContain("Continue to Stripe");
  });
  it("keeps a cancelled checkout separate from a cancelled order", () => {
    expect(render("canceled")).toContain("Resume checkout");
    const closed = render("canceled", { status: "cancelled" });
    expect(closed).toContain("Order cancelled.");
    expect(closed).not.toContain("Resume checkout");
  });
  it("shows the paid receipt with item totals and invoice when complete", () => {
    const html = render("success", {
      isPaid: true,
      status: "paid",
      customerNote: "Ring twice",
    });
    expect(html).toContain("Order confirmed.");
    expect(html).toContain("$190.00");
    expect(html).toContain("Ring twice");
    expect(html).toContain('href="/orders/cf7b4e21-1234?view=invoice"');
    expect(
      render("success", { isPaid: true, discount: undefined }),
    ).not.toContain("View invoice");
  });
  it.each(["success", "canceled"] as const)(
    "respects review and settlement on a %s redirect",
    (returned) => {
      const html = render(returned, { isPaid: true, status: "payment_review" });
      expect(html).toContain("Payment needs review.");
      expect(html).not.toContain("Order confirmed.");
      expect(html).not.toContain("Resume checkout");
      expect(render(returned, { isPaid: true, status: "refunded" })).toContain(
        "Checkout closed.",
      );
    },
  );
});
describe("payment countdown", () => {
  const end = "2026-12-20T12:00:00Z";
  const at = (seconds: number) =>
    paymentCountdown(end, Date.parse(end) - seconds * 1000);
  it("shows seconds, hour rollover and the existing-session threshold", () => {
    expect(at(3600)?.label).toBe("1:00:00");
    expect(at(1860)?.resumeOnly).toBe(false);
    expect(at(1859)).toMatchObject({ label: "30:59", resumeOnly: true });
    expect(at(119)).toMatchObject({ label: "01:59", urgent: true });
    expect(at(-1)?.label).toBe("00:00");
    expect(paymentCountdown("invalid", 0)).toBeNull();
    expect(paymentCountdown(undefined, 0)).toBeNull();
  });
});
