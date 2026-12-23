import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Invoice } from "@/components/forge/invoice";
import { OrderTimeline } from "@/components/forge/order-timeline";
import {
  orderProgress,
  orderActionEligibility,
  paymentLabel,
} from "@/lib/order-detail";
import type { Order } from "@/lib/types";

const order: Order = {
  id: "cf7b4e21-1234",
  userId: "user",
  paymentMethod: "stripe",
  isPaid: true,
  status: "delivered",
  items: [{ productId: "test", name: "GPU & <test>", quantity: 2, price: 100 }],
  subtotal: 200,
  discount: 10,
  shipping: 0,
  tax: 0,
  total: 190,
};
describe("Order details and tracking", () => {
  it.each(["requested", "approved", "rejected", "completed"])(
    "keeps a %s return separate from a delivered order",
    (returnStatus) => {
      const record = { ...order, returnStatus };
      expect(orderActionEligibility(record).canReturn).toBe(false);
      expect(orderProgress(record).isReturn).toBe(true);
    },
  );
  it("does not infer a return from an independent refund", () => {
    const record = { ...order, status: "refunded" as const };
    expect(orderProgress(record).steps).toEqual(["Placed", "Refunded"]);
    expect(paymentLabel(record)).toBe("Refunded");
  });
  it("stops fulfillment and actions when reconciliation is pending", () => {
    const record = {
      ...order,
      paymentResult: { reconciliationRequired: true },
    };
    expect(orderProgress(record).title).toBe("Payment review.");
    expect(orderActionEligibility(record)).toEqual({
      canReturn: false,
      canCancel: false,
    });
    expect(paymentLabel(record)).toBe("In review");
  });
  it("labels the current stage without inventing a delivery timestamp", () => {
    const html = renderToStaticMarkup(
      <OrderTimeline
        order={{ ...order, status: "shipped" }}
        open
        onToggle={() => {}}
        onRefresh={() => {}}
        checking={false}
        refreshed={false}
      />,
    );
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("Shipped");
    expect(html).not.toContain("<time");
  });
  it("keeps quantity, totals, discounts and escaped product names in the invoice", () => {
    const html = renderToStaticMarkup(<Invoice order={order} visible />);
    for (const text of [
      "GPU &amp; &lt;test&gt;",
      "$200.00",
      "−$10.00",
      "$190.00",
      "Free",
      "Download invoice",
      "Print / Save PDF",
    ])
      expect(html).toContain(text);
  });
  it("does not expose an incomplete invoice, even through a direct link", () => {
    expect(
      renderToStaticMarkup(
        <Invoice order={{ ...order, shipping: undefined }} visible />,
      ),
    ).toBe("");
  });
});
