import {
  Check,
  ChevronDown,
  ShoppingBag,
  Box,
  Truck,
  MapPin,
  Undo2,
  Ban,
  CreditCard,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { Order } from "@/lib/types";
import { orderProgress, orderNeedsPaymentReview } from "@/lib/order-detail";
import { orderDate, ORDER_STATUS_LABELS } from "@/lib/order-history";
import { itemCount } from "./order-record";
import { formatDistanceToNow } from "date-fns";

const icons: Record<string, typeof Box> = {
  Placed: ShoppingBag,
  Processing: Box,
  Shipped: Truck,
  Delivered: MapPin,
  Cancelled: Ban,
  Refunded: CreditCard,
  Requested: Undo2,
  Returned: Box,
  Approved: Check,
  Declined: Ban,
  "In review": ShieldCheck,
};

export function OrderTimeline({
  order,
  open,
  onToggle,
  onRefresh,
  checking,
  refreshed,
}: {
  order: Order;
  open: boolean;
  onToggle: () => void;
  onRefresh: () => void;
  checking: boolean;
  refreshed: boolean;
}) {
  const { steps, current, description, isReturn } = orderProgress(order);
  const name = steps[current];
  const title = isReturn ? "Return status" : "Order tracking";
  const date = orderDate(order.createdAt);
  const CurrentIcon = icons[name];
  return (
    <section aria-label={title} id="order-tracking">
      <div className="progressline">
        <ol
          className="steps"
          style={
            {
              "--count": steps.length,
              "--step": current,
            } as React.CSSProperties
          }
        >
          {steps.map((step, i) => {
            const Icon = i < current ? Check : icons[step];
            return (
              <li
                key={step}
                className={
                  "step " +
                  (i === current ? "now" : i > current ? "later" : "done")
                }
                aria-current={i === current ? "step" : undefined}
              >
                <span>
                  <Icon className="ico" />
                </span>
                {step}
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="disclose"
          aria-expanded={open}
          aria-controls="order-events"
          onClick={onToggle}
        >
          {open
            ? "Hide details"
            : isReturn
              ? "Return details"
              : order.status === "cancelled"
                ? "View history"
                : "Tracking details"}
          <ChevronDown className="ico" />
        </button>
      </div>
      <div className="events" id="order-events" hidden={!open}>
        <div className="row split">
          <h2 className="display">{title}</h2>
          <button
            type="button"
            className="link"
            disabled={checking}
            onClick={onRefresh}
          >
            <RefreshCw className={"ico" + (checking ? " spin" : "")} />
            <span aria-live="polite">
              {checking
                ? "Checking…"
                : refreshed
                  ? "Up to date"
                  : "Check status"}
            </span>
          </button>
        </div>
        <ol>
          {current > 0 && (
            <li className="event">
              <CurrentIcon className="ico" />
              <div>
                <strong>
                  {isReturn && ["Requested", "Approved", "Declined"].includes(name)
                    ? "Return " + name.toLowerCase()
                    : name}
                </strong>
                <p className="caption">{description}</p>
              </div>
            </li>
          )}
          {isReturn && (
            <li className="event">
              <MapPin className="ico" />
              <div>
                <strong>Delivered</strong>
                <p className="caption">Your original order was delivered.</p>
              </div>
            </li>
          )}
          {order.isPaid && !orderNeedsPaymentReview(order) && (
            <li className="event">
              <CreditCard className="ico" />
              <div>
                <strong>Payment received</strong>
                <p className="caption">
                  {order.paymentMethod === "stripe"
                    ? "Paid through Stripe."
                    : "Payment confirmed."}
                </p>
              </div>
            </li>
          )}
          <li className="event">
            <ShoppingBag className="ico" />
            <div>
              <strong>Order placed</strong>
              <p className="caption">
                {itemCount(order)}
                {order.address?.city &&
                  " for delivery to " +
                    [order.address.city, order.address.state]
                      .filter(Boolean)
                      .join(", ")}
              </p>
            </div>
            {date && <time dateTime={date.iso}>{date.label}</time>}
          </li>
        </ol>
        <dl className="references caption">
          <div>
            <dt>Order reference</dt>
            <dd>{order.id}</dd>
          </div>
          <div>
            <dt>Order status</dt>
            <dd>{ORDER_STATUS_LABELS[order.status] || order.status}</dd>
          </div>
          <div>
            <dt>Placed</dt>
            <dd>
              {date
                ? formatDistanceToNow(new Date(date.iso), { addSuffix: true })
                : "Not recorded"}
            </dd>
          </div>
          {order.paymentIntentId && (
            <div>
              <dt>Payment reference</dt>
              <dd>{order.paymentIntentId}</dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}
