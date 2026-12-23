import type { Order, OrderItem } from "./types";

export function orderNeedsPaymentReview(
  order: Pick<Order, "status" | "paymentResult">,
) {
  return (
    order.status !== "refunded" &&
    (order.status === "payment_review" ||
      order.paymentResult?.reconciliationRequired === true)
  );
}

/** Display eligibility mirrors the existing order actions; the server rechecks it. */
export function orderActionEligibility(
  order: Pick<
    Order,
    "status" | "isPaid" | "paymentMethod" | "paymentResult" | "returnStatus"
  >,
) {
  return {
    canCancel:
      !orderNeedsPaymentReview(order) &&
      order.status === "pending" &&
      !order.isPaid &&
      order.paymentMethod === "cod",
    canReturn:
      !orderNeedsPaymentReview(order) &&
      order.status === "delivered" &&
      (!order.returnStatus || order.returnStatus === "none"),
  };
}

export function recordedOrderAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function recordedLineTotal(
  item: Pick<OrderItem, "price" | "quantity">,
): number | undefined {
  if (
    !recordedOrderAmount(item.price) ||
    !Number.isSafeInteger(item.quantity) ||
    item.quantity < 1
  )
    return undefined;
  const total = item.price * item.quantity;
  return recordedOrderAmount(total) ? total : undefined;
}

/** Only complete, recorded pricing can be printed or downloaded. */
export function hasInvoicePricing(
  order: Pick<
    Order,
    "subtotal" | "discount" | "shipping" | "tax" | "total" | "items"
  >,
) {
  return (
    [
      order.subtotal,
      order.discount,
      order.shipping,
      order.tax,
      order.total,
    ].every(recordedOrderAmount) &&
    order.items.length > 0 &&
    order.items.every((item) => recordedLineTotal(item) !== undefined)
  );
}

export function recordedOrderDate(value: string | undefined) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

export function paymentLabel(order: Order) {
  if (orderNeedsPaymentReview(order)) return "In review";
  if (order.status === "refunded") return "Refunded";
  if (order.isPaid) return "Paid";
  if (order.status === "cancelled") return "No charge";
  return order.paymentMethod === "cod" ? "Due on delivery" : "Unpaid";
}

export function orderProgress(order: Order) {
  const city = order.address?.city;
  const delivery = ["Placed", "Processing", "Shipped", "Delivered"];
  const returns = ["Delivered", "Requested", "Returned", "Refunded"];
  function view(
    title: string,
    description: string,
    current = 0,
    steps = delivery,
  ) {
    return {
      title,
      description,
      current,
      steps,
      isReturn: steps[0] === "Delivered",
    };
  }
  if (orderNeedsPaymentReview(order))
    return view(
      "Payment review.",
      "Fulfillment is paused while we check your payment. You don’t need to pay again.",
      1,
      ["Placed", "In review"],
    );
  if (order.status === "cancelled")
    return view(
      "Order cancelled.",
      order.isPaid
        ? "This order won’t ship."
        : "This order won’t ship. No payment was collected.",
      1,
      ["Placed", "Cancelled"],
    );
  if (order.status === "refunded")
    return view(
      "Refund issued.",
      "Your payment has been refunded.",
      order.returnStatus === "completed" ? 3 : 1,
      order.returnStatus === "completed" ? returns : ["Placed", "Refunded"],
    );
  if (order.status === "returned" || order.returnStatus === "completed")
    return view(
      "Gear returned.",
      "Your return is complete. Check the payment status below for refund updates.",
      2,
      returns,
    );
  if (order.returnStatus === "rejected")
    return view(
      "Return declined.",
      "Your return request was reviewed and declined.",
      2,
      ["Delivered", "Requested", "Declined"],
    );
  if (order.returnStatus === "approved")
    return view(
      "Return approved.",
      "Your return request was approved. A refund hasn’t been confirmed yet.",
      2,
      ["Delivered", "Requested", "Approved", "Returned"],
    );
  if (order.returnStatus === "requested")
    return view(
      "Return requested.",
      "We’ve received your request. It’s awaiting review.",
      1,
      returns,
    );
  if (order.status === "delivered")
    return view(
      "Delivered.",
      city
        ? "Your order has been delivered to " + city + "."
        : "Your order has been delivered.",
      3,
    );
  if (order.status === "shipped")
    return view(
      "On the way.",
      city
        ? "Your gear has shipped and is heading to " + city + "."
        : "Your gear has shipped.",
      2,
    );
  if (
    !order.isPaid &&
    order.paymentMethod === "stripe" &&
    ["pending", "processing"].includes(order.status)
  )
    return view(
      "Payment due.",
      "Your order is saved. Check payment options below.",
      order.status === "processing" ? 1 : 0,
    );
  if (order.status === "processing")
    return view("Packing up.", "We’re getting your gear ready to ship.", 1);
  if (order.isPaid)
    return view(
      "Payment in.",
      "We’ve received your payment. Up next, packing your gear.",
    );
  return view(
    "Order placed.",
    order.paymentMethod === "cod"
      ? "Pay when your order arrives. You can cancel while it’s pending."
      : "We’ve received your order.",
  );
}
