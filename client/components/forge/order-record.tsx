import { CheckCircle2, Clock, Package } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { paymentLabel, recordedOrderAmount } from "@/lib/order-detail";
import { orderItemCount } from "@/lib/order-history";
import type { Order, OrderItem } from "@/lib/types";
import { ProductImage } from "./product-image";

export const amount = (value: unknown) =>
  recordedOrderAmount(value) ? formatPrice(value) : "Not recorded";
export function itemCount(order: Order) {
  const count = orderItemCount(order);
  return count + (count === 1 ? " item" : " items");
}
export function OrderPhoto({ item }: { item: OrderItem }) {
  return item.image && /^(?:https?:\/\/|\/(?!\/))/.test(item.image) ? (
    <ProductImage
      src={item.image}
      width={160}
      height={160}
      alt=""
      unoptimized
    />
  ) : (
    <span className="empty-photo">
      <Package aria-hidden="true" />
    </span>
  );
}
export function ShippingAddress({ order }: { order: Order }) {
  const a = order.address;
  if (!a) return <p>No shipping address recorded.</p>;
  return (
    <address>
      {a.fullName || "Recipient not recorded"}
      <br />
      {a.address || "Street address not recorded"}
      <br />
      {[[a.city, a.state].filter(Boolean).join(", "), a.postalCode]
        .filter(Boolean)
        .join(" ") || "City and postal details not recorded"}
      <br />
      {a.country || "Country not recorded"}
      {a.phoneNumber && (
        <>
          <br />
          {a.phoneNumber}
        </>
      )}
    </address>
  );
}
export function PaymentRecord({ order }: { order: Order }) {
  const label = paymentLabel(order);
  const confirmed = label === "Paid" || label === "Refunded";
  const Icon = confirmed ? CheckCircle2 : Clock;
  return (
    <>
      <p>
        {order.paymentMethod === "cod"
          ? "Cash on delivery"
          : order.paymentMethod === "stripe"
            ? "Stripe"
            : order.paymentMethod === "paypal"
              ? "PayPal"
              : "Not recorded"}
      </p>
      <span className={"stamp" + (confirmed ? "" : " wait")}>
        <Icon className="ico" />
        {label}
      </span>
    </>
  );
}
export function OrderTotals({ order }: { order: Order }) {
  return (
    <dl className="sums">
      <div className="row split">
        <dt>Subtotal</dt>
        <dd>
          <b>{amount(order.subtotal)}</b>
        </dd>
      </div>
      {order.discount !== 0 && (
        <div className="row split saving">
          <dt>Discount</dt>
          <dd>
            <b>
              {recordedOrderAmount(order.discount)
                ? "−" + amount(order.discount)
                : "Not recorded"}
            </b>
          </dd>
        </div>
      )}
      <div className="row split">
        <dt>Shipping</dt>
        <dd>
          <b className={order.shipping === 0 ? "free" : undefined}>
            {order.shipping === 0 ? "Free" : amount(order.shipping)}
          </b>
        </dd>
      </div>
      <div className="row split">
        <dt>Tax</dt>
        <dd>
          <b>{amount(order.tax)}</b>
        </dd>
      </div>
      <div className="row split grand">
        <dt>
          <strong>Total</strong>
        </dt>
        <dd>
          <b>{amount(order.total)}</b>
        </dd>
      </div>
    </dl>
  );
}
