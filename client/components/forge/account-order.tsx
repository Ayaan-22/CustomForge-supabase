import Link from "next/link";
import { Check, Truck, ArrowRight, Package, CheckCircle2 } from "lucide-react";
import type { Order } from "@/lib/types";
import { orderDate, ORDER_STATUS_LABELS } from "@/lib/order-history";
import { orderNeedsPaymentReview, recordedLineTotal } from "@/lib/order-detail";
import { displayMoney } from "@/lib/product-detail";
import { ProductImage } from "./product-image";
import { OrderPaymentAction } from "@/components/order-payment-action";

const steps = ["Placed", "Processing", "Shipped", "Delivered"];
const progress: Partial<Record<Order["status"], number>> = {
  pending: 0,
  paid: 0,
  processing: 1,
  shipped: 2,
  delivered: 3,
};
export function AccountOrder({
  order,
  history = false,
}: {
  order: Order;
  history?: boolean;
}) {
  const date = orderDate(order.createdAt);
  const status = orderNeedsPaymentReview(order)
    ? "payment_review"
    : order.status;
  const current = progress[status];
  const Badge =
    status === "delivered"
      ? CheckCircle2
      : status === "shipped"
        ? Truck
        : Package;
  const limit = history ? 3 : 1;
  const more = order.items.length - limit;
  const payment =
    status === "payment_review"
      ? "Payment received · needs review"
      : order.isPaid
        ? "Payment received"
        : order.paymentMethod === "cod"
          ? "Cash on delivery"
          : "Payment not recorded";
  const method =
    order.paymentMethod === "stripe"
      ? "Stripe"
      : order.paymentMethod === "paypal"
        ? "PayPal"
        : order.paymentMethod === "cod" && order.isPaid
          ? "COD"
          : "";
  return (
    <article className="parcel" aria-label={"Order " + order.id.slice(0, 8)}>
      <div className="row order-meta split">
        <span className="mini">
          <b>#{order.id.slice(0, 8).toUpperCase()}</b> ·{" "}
          {date ? (
            <time dateTime={date.iso}>{date.label}</time>
          ) : (
            "Order date unavailable"
          )}
        </span>
        <span className={"stamp" + (status === "delivered" ? " done" : "")}>
          <Badge className="ico" />
          {ORDER_STATUS_LABELS[status] || status}
        </span>
      </div>
      {order.items.slice(0, limit).map((item, i) => {
        const line = recordedLineTotal(item);
        return (
          <div className="orderitem" key={i}>
            {item.image && /^(?:https?:\/\/|\/(?!\/))/.test(item.image) ? (
              <ProductImage src={item.image} width={126} height={126} alt="" />
            ) : (
              <span className="missing-photo">
                <Package />
              </span>
            )}
            <div>
              <div className="pname">{item.name || "Item " + (i + 1)}</div>
              <p className="mini">
                Qty {item.quantity}
                {history && (
                  <>
                    {" "}
                    · {line == null ? "Price not listed" : displayMoney(line)}
                  </>
                )}
              </p>
            </div>
            {i === 0 && (
              <div className="sum">
                <span className="sr-only">Order total </span>
                {order.total != null
                  ? displayMoney(order.total)
                  : "Total unavailable"}
              </div>
            )}
          </div>
        );
      })}
      {!order.items.length && (
        <p className="plain">
          Order total ·{" "}
          {order.total != null ? displayMoney(order.total) : "Unavailable"}
        </p>
      )}
      {more > 0 && (
        <p className="mini">
          + {more} more {more === 1 ? "product" : "products"} in order details
        </p>
      )}
      {current !== undefined && current < 3 && (
        <div className="track" aria-label="Order progress" data-step={current}>
          {steps.map((name, i) => (
            <div
              key={name}
              className={current === i ? "now" : i > current ? "later" : ""}
              aria-current={i === current ? "step" : undefined}
            >
              <span>
                {i < current ? (
                  <Check className="ico" />
                ) : i === current ? (
                  <Badge className="ico" />
                ) : null}
              </span>
              {name}
            </div>
          ))}
        </div>
      )}
      <div className="parcelend row split">
        <span className="strong">
          {payment}
          {method && " · " + method}
        </span>
        <OrderPaymentAction order={order} compact />
        <Link
          href={"/orders/" + encodeURIComponent(order.id)}
          prefetch={false}
          className="primary"
        >
          View order
          <ArrowRight className="ico" />
        </Link>
      </div>
    </article>
  );
}
