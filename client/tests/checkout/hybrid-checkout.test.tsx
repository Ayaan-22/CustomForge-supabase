import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CheckoutReceipt,
  CheckoutConfirmation,
  CheckoutRecovery,
} from "@/components/forge/checkout-views";
import { PaymentPicker, OrderReview } from "@/components/forge/checkout-panels";
const lines = [
  { id: "abc", name: "CPU", quantity: 2, amount: 200, brand: "AMD" },
];
const charges = {
  subtotal: 200,
  discount: 10,
  shipping: 0,
  tax: 19,
  total: 209,
};
describe("Checkout and confirmation", () => {
  it("uses server line totals, quantities and charges exactly once", () => {
    const html = renderToStaticMarkup(
      <CheckoutReceipt lines={lines} charges={charges} code="SAVE" />,
    );
    for (const text of [
      "2 items",
      "Qty 2",
      "AMD",
      "/products/abc",
      "$200.00",
      "SAVE",
      "$10.00",
      "Free",
      "$19.00",
      "$209.00",
    ])
      expect(html).toContain(text);
    expect(html).not.toContain("$400");
  });
  it("never invents free shipping or zero totals for a missing receipt", () => {
    const html = renderToStaticMarkup(<CheckoutReceipt lines={lines} />);
    expect(html).toContain("Unavailable");
    expect(html).not.toMatch(/Free|\$0\.00/);
  });
  it("supports cash and hosted card entry when saved cards cannot load", () => {
    const html = renderToStaticMarkup(
      <PaymentPicker cards={[]} cod={false} select={() => {}} failed />,
    );
    expect(html).toContain("Cash on delivery");
    expect(html).toContain("Enter details on Stripe");
    expect(html).not.toContain("4242");
  });
  it("blocks a changed order at review and escapes the note", () => {
    const html = renderToStaticMarkup(
      <OrderReview
        address={{
          id: "a",
          fullName: "QA Buyer",
          address: "18 Test Street",
          city: "Austin",
          country: "US",
          state: "TX",
          postalCode: "78704",
          phoneNumber: "5125550100",
        }}
        email="test@example.invalid"
        cod
        note="<test>"
        lines={lines}
        total={209}
        disabled="Review changed prices"
        confirm={() => {}}
        back={() => {}}
      />,
    );
    expect(html).toContain("Review changed prices");
    expect(html).toMatch(/disabled=""[^>]*>Confirm order/);
    expect(html).toContain("&lt;test&gt;");
  });
  it("shows the saved order with no new purchase action for cash on delivery", () => {
    const html = renderToStaticMarkup(
      <CheckoutConfirmation
        order={{
          ...charges,
          id: "saved",
          userId: "test",
          status: "pending",
          isPaid: false,
          paymentMethod: "cod",
          customerNote: "Ring bell",
          items: [{ productId: "abc", name: "CPU", quantity: 2, price: 100 }],
        }}
      />,
    );
    for (const text of [
      "Cash on delivery",
      "Ring bell",
      "/orders/saved",
      "$209.00",
    ])
      expect(html).toContain(text);
    expect(html).not.toMatch(/Paid with Stripe|Place order|Edit bag/);
  });
  it("does not allow a new request if browser storage failed", () => {
    const html = renderToStaticMarkup(
      <CheckoutRecovery
        error="Storage unavailable"
        orderError={null}
        pending={false}
        onRetry={() => {}}
      />,
    );
    expect(html).toContain("View orders");
    expect(html).not.toContain("Retry original checkout");
  });
});
