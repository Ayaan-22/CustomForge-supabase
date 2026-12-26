"use client";

import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-order-detail.css";
import "@/app/forge-payment.css";
import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Ban,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  LockKeyhole,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { usePaymentClock } from "@/hooks/use-payment-clock";
import { useStripeHandoff } from "@/hooks/use-stripe-handoff";
import {
  paymentPresentation,
  paymentCountdown,
} from "@/lib/payment-presentation";
import { recordedLineTotal, hasInvoicePricing } from "@/lib/order-detail";
import type { Order } from "@/lib/types";
import { PagePending } from "./pending";
import { Brand } from "./brand";
import {
  OrderPhoto,
  OrderTotals,
  ShippingAddress,
  amount,
  itemCount,
} from "./order-record";
import {
  PaymentHeader,
  type PaymentScreen,
  type Countdown,
} from "./payment-header";

type Refresh = { checking: boolean; refresh: () => Promise<unknown> };
type PaymentProps = Refresh & {
  order: Order;
  returned?: "success" | "canceled";
};

export function PaymentAccess({
  orderId,
  loading,
  unconfirmed,
  error,
  checking,
  refresh,
}: Refresh & {
  orderId: string;
  loading: boolean;
  unconfirmed?: boolean;
  error?: string;
}) {
  if (loading)
    return (
      <PagePending
        view="payment"
        message="Checking your order and payment status…"
      >
        <div className="state-actions">
          <Link
            prefetch={false}
            href={"/orders/" + encodeURIComponent(orderId)}
          >
            Back to your order
          </Link>
          <Link prefetch={false} href="/orders">
            All orders
          </Link>
        </div>
      </PagePending>
    );
  return (
    <div className="forge-bag order-ui payment-ui">
      <div className="gutter">
        <section className="access" role="alert">
          <div className="kicker">My orders</div>
          <h1 className="display">
            {unconfirmed
              ? "Payment unconfirmed."
              : "We couldn’t load this order."}
          </h1>

          <p>
            {unconfirmed
              ? "We couldn’t confirm your payment. Check its status before paying again."
              : error ||
                "We can’t verify the order right now. Try again or return to your orders."}
          </p>
          <button className="primary" disabled={checking} onClick={refresh}>
            {checking
              ? "Loading order…"
              : unconfirmed
                ? "Check payment status"
                : "Retry loading order"}
            <RefreshCw className="ico" />
          </button>
          <Link
            className="link payback"
            href={"/orders/" + encodeURIComponent(orderId)}
            prefetch={false}
          >
            <ArrowLeft className="ico" />
            Back to your order
          </Link>
          <div>
            <Link href="/orders" className="link payback" prefetch={false}>
              All orders
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

// The countdown ticks once per second. The product list only changes on order updates.
const Summary = memo(function Summary({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <aside className="payaside" aria-labelledby="payment-summary">
      <div className="summary">
        <h2>
          <button
            className="showgoods"
            aria-expanded={expanded}
            aria-controls="payment-items"
            onClick={() => setExpanded(!expanded)}
          >
            <span className="display" id="payment-summary">
              Order summary
            </span>
            <span className="row caption">
              {itemCount(order)}
              <ChevronDown className="ico" />
            </span>
          </button>
        </h2>
        <ul id="payment-items" className="payment-items" hidden={!expanded}>
          {order.items.map((item, i) => (
            <li key={item.productId + "-" + i} className="item">
              <span className="picture">
                <OrderPhoto item={item} />
              </span>
              <div>
                <strong>{item.name || "Ordered product"}</strong>
                <p className="caption">Qty {item.quantity}</p>
              </div>
              <b>{amount(recordedLineTotal(item))}</b>
            </li>
          ))}
          {!order.items.length && (
            <li className="caption">No items recorded.</li>
          )}
        </ul>
        <OrderTotals order={order} />
      </div>
    </aside>
  );
});

function Delivery({ order }: { order: Order }) {
  return (
    <div className="delivery">
      <h3 className="row">
        <MapPin className="ico" />
        Shipping to
      </h3>
      <div className="caption">
        <ShippingAddress order={order} />
      </div>
    </div>
  );
}

function Help({ timed }: { timed: boolean }) {
  const questions = [
    [
      "What happens on Stripe?",
      "Stripe handles your card information. Review the amount, choose a payment method and complete any bank verification on Stripe. We’ll check your payment when you return.",
    ],
    [
      "What if I’ve already paid?",
      "Check your payment status before trying again. If we’re still waiting for confirmation, keep your order number and check back later.",
    ],
    ...(timed
      ? [
          [
            "What if the timer runs out?",
            "Pay within two hours of placing your order. Start a new checkout with at least 31 minutes remaining. An existing checkout can be resumed until it expires. We check for payment before automatically cancelling unpaid orders.",
          ],
        ]
      : []),
  ];
  return (
    <section className="help" aria-label="Payment questions">
      {questions.map(([title, answer]) => (
        <details key={title} name="payment-help">
          <summary className="row split">
            {title}
            <Plus className="ico" />
          </summary>
          <p className="caption">{answer}</p>
        </details>
      ))}
    </section>
  );
}

function CheckStatus({
  checking,
  refresh,
  message,
}: Refresh & { message: string }) {
  const [requested, setRequested] = useState(false);
  return (
    <>
      <button
        className="link"
        disabled={checking}
        onClick={async () => {
          setRequested(false);
          await refresh();
          setRequested(true);
        }}
      >
        <RefreshCw className={"ico" + (checking ? " pulse" : "")} />
        {checking ? "Checking…" : "Check payment status"}
      </button>
      {requested && !checking && (
        <div className="tip" role="status">
          <Clock className="ico" />
          {message}
        </div>
      )}
    </>
  );
}

type Handoff = ReturnType<typeof useStripeHandoff>;
function Ready({
  order,
  checking,
  refresh,
  countdown,
  handoff,
  screen,
}: PaymentProps & {
  countdown: Countdown;
  handoff: Handoff;
  screen: PaymentScreen;
}) {
  const price = amount(order.total);
  const label = handoff.pending
    ? "Preparing checkout…"
    : screen === "canceled"
      ? "Resume checkout"
      : "Continue to Stripe";
  return (
    <section>
      <div className="paytitle row split">
        <h2 className="display">Secure checkout</h2>
        <span className="stripe-type">stripe</span>
      </div>
      <div className="row due">
        <div className="token">
          <CreditCard className="ico" />
        </div>
        <div>
          <h3>Pay with Stripe</h3>
          <p>
            Choose your payment method on Stripe. You’ll return here when you’re
            done.
          </p>
        </div>
      </div>
      {handoff.error ? (
        <div className="tip alert" role="alert">
          <AlertCircle className="ico" />
          <div>
            <strong>Checkout could not open.</strong>
            <p>{handoff.error}</p>
            <p>Your saved order is still available.</p>
          </div>
        </div>
      ) : (
        screen === "canceled" && (
          <div className="tip" role="status">
            <AlertCircle className="ico" />
            Payment hasn’t been confirmed. If you paid, check your status before
            trying again.
          </div>
        )
      )}
      {countdown?.resumeOnly && (
        <p className="urgent-note">
          You can resume an existing checkout until it expires. A new checkout
          requires at least 31 minutes remaining.
        </p>
      )}
      <button
        type="button"
        className="primary paygo"
        aria-label={label + ". Pay " + price + " with Stripe"}
        disabled={checking || handoff.pending}
        onClick={handoff.start}
      >
        <span className="row">
          <LockKeyhole className="ico" />
          {label}
        </span>
        <span className="row">
          <strong>{price}</strong>
          <ArrowUpRight className="ico" />
        </span>
      </button>
      <div className="row assurance">
        <ShieldCheck className="ico" />
        Card details are entered on Stripe.
      </div>
      <div className="checkline row split">
        <span>Already paid?</span>
        <CheckStatus
          checking={checking}
          refresh={refresh}
          message="No payment confirmed yet. If you’ve paid, wait and check again before retrying."
        />
      </div>
      <Link
        className="link payback"
        href={"/orders/" + encodeURIComponent(order.id)}
        prefetch={false}
      >
        <ArrowLeft className="ico" />
        Back to order
      </Link>
      <Delivery order={order} />
      <Help timed={!!countdown} />
    </section>
  );
}

function Transfer({
  order,
  outgoing,
  stay,
}: {
  order: Order;
  outgoing: boolean;
  stay: () => void;
}) {
  const brand = <Brand compact workshop className="brand" />;
  const stripe = <span className="stripe-type">stripe</span>;
  return (
    <section className="transfer" aria-live="polite">
      <div className="bridge" aria-hidden="true">
        {outgoing ? brand : stripe}
        <div className={"wire" + (outgoing ? "" : " reverse")}>
          <span>
            {outgoing ? (
              <LockKeyhole className="ico" />
            ) : (
              <ShieldCheck className="ico" />
            )}
          </span>
        </div>
        {outgoing ? stripe : brand}
      </div>
      <h2 className="display">
        {outgoing ? "Connecting securely…" : "Confirming your payment…"}
      </h2>
      <p className="caption">
        {outgoing
          ? "You’re heading to Stripe to pay " +
            amount(order.total) +
            " for order #" +
            order.id.slice(0, 8).toUpperCase() +
            "."
          : "You can leave this page and check your order later. Please don’t pay again while we confirm the result."}
      </p>
      <button className="link" onClick={stay}>
        {outgoing ? "Stay on CustomForge" : "Check later"}
      </button>
    </section>
  );
}

function InvoiceLink({ order }: { order: Order }) {
  return hasInvoicePricing(order) ? (
    <Link
      className="link payback"
      href={"/orders/" + encodeURIComponent(order.id) + "?view=invoice"}
      prefetch={false}
    >
      <FileText className="ico" />
      View invoice
    </Link>
  ) : null;
}

function Success({ order }: { order: Order }) {
  const first = order.address?.fullName?.trim().split(/\s+/)[0];
  return (
    <section className="thank" aria-live="polite">
      <div className="victory">
        <Check className="ico" />
      </div>
      <h2 className="display">
        {first ? "Thanks, " + first + "." : "Thanks for your order!"}
      </h2>
      <p>
        Order <b>#{order.id.slice(0, 8).toUpperCase()}</b> · {itemCount(order)}
      </p>
      <p className="caption">
        We received your payment
        {order.total != null ? " of " + amount(order.total) : ""} through
        Stripe.
      </p>
      <Delivery order={order} />
      {order.customerNote && (
        <div className="note">
          <h3>Order note</h3>
          <p>{order.customerNote}</p>
        </div>
      )}
      <Link
        href={"/orders/" + encodeURIComponent(order.id)}
        prefetch={false}
        className="primary"
      >
        Order details <ArrowRight className="ico" />
      </Link>
      <div className="links">
        <InvoiceLink order={order} />
        <Link href="/products" className="link payback">
          Keep shopping
        </Link>
      </div>
    </section>
  );
}

function Result({
  order,
  checking,
  refresh,
  screen,
}: PaymentProps & {
  screen:
    | "confirmed"
    | "delivery"
    | "pending"
    | "review"
    | "expired"
    | "missing-total"
    | "closed"
    | "unavailable";
}) {
  const views = {
    pending: [
      "Payment pending",
      "Stripe hasn’t confirmed a result yet. Check again later before starting another payment.",
      Clock,
    ],
    confirmed: [
      "Payment confirmed.",
      "You’ve already paid for this order. There’s nothing else to pay.",
      CheckCircle2,
    ],
    review: [
      "Payment needs review.",
      "Your payment was received after the item reservation ended. Fulfillment is paused during review. Do not pay again; contact store support with your order number.",
      ShieldCheck,
    ],
    expired: [
      "Payment window ended.",
      "We’re checking for a completed payment before automatically cancelling this unpaid order. If you already paid, wait for confirmation.",
      Clock,
    ],
    closed: [
      "Payment is unavailable for this order.",
      "This order is " +
        order.status +
        ". Review your order details for next steps.",
      Ban,
    ],
    delivery: [
      "Cash on delivery",
      "Payment will be collected on delivery. You don’t need to pay online.",
      Box,
    ],
    "missing-total": [
      "Order total needs a refresh.",
      "We couldn’t verify the order total. Refresh the order before continuing.",
      AlertCircle,
    ],
    unavailable: [
      "This payment method is unavailable.",
      "Review your order details or contact store support for help with payment.",
      AlertCircle,
    ],
  } as const;
  const [title, copy, Icon] = views[screen];
  return (
    <section className="payment-result forge-resolved">
      <div className="paytitle row split">
        <h2 className="display">{title}</h2>
      </div>
      <div className="row due">
        <div className="token">
          <Icon
            className={screen === "confirmed" ? "ico forge-confirmed" : "ico"}
          />
        </div>
        <div>
          <p>{copy}</p>
        </div>
      </div>
      <Link
        href={"/orders/" + encodeURIComponent(order.id)}
        prefetch={false}
        className="primary"
      >
        View order details <ArrowRight className="ico" />
      </Link>
      {screen === "confirmed" || screen === "delivery" ? (
        <InvoiceLink order={order} />
      ) : screen === "closed" ? (
        <Link href="/orders" className="link payback" prefetch={false}>
          All orders
        </Link>
      ) : (
        <div className="checkline row split">
          <CheckStatus checking={checking} refresh={refresh} message={copy} />
        </div>
      )}
      <Delivery order={order} />
    </section>
  );
}

export function PaymentExperience(props: PaymentProps) {
  const { order, returned } = props;
  const now = usePaymentClock(
    order.isPaid === false && order.paymentMethod === "stripe"
      ? order.paymentExpiresAt
      : undefined,
    1000,
  );
  const status = paymentPresentation(order, now);
  const countdown = paymentCountdown(order.paymentExpiresAt, now);
  const [waiting, setWaiting] = useState(false);
  const handoff = useStripeHandoff(
    order,
    status === "ready" && returned !== "success",
  );
  const container = useRef<HTMLDivElement>(null);
  const verifying = returned === "success" && status === "ready";
  useEffect(() => {
    if (!verifying) return;
    const timeout = window.setTimeout(() => setWaiting(true), 10000);
    return () => window.clearTimeout(timeout);
  }, [verifying]);
  useEffect(() => {
    if (handoff.opening) container.current?.scrollIntoView({ block: "start" });
  }, [handoff.opening]);

  // A Stripe return URL is a reason to check the order, never proof of settlement.
  function screenForOrder(): PaymentScreen {
    if (returned === "success" && status === "confirmed") return "success";
    if (status !== "ready") return status;
    if (verifying) return waiting ? "pending" : "verifying";
    if (handoff.opening) return "opening";
    if (handoff.error) return "failed";
    return returned === "canceled" ? "canceled" : "ready";
  }
  const screen = screenForOrder();
  return (
    <div className="forge-bag order-ui payment-ui">
      <div className="gutter">
        <div className="payview" ref={container} key={screen}>
          <PaymentHeader order={order} screen={screen} countdown={countdown} />
          {screen === "opening" || screen === "verifying" ? (
            <Transfer
              order={order}
              outgoing={screen === "opening"}
              stay={
                screen === "opening" ? handoff.stay : () => setWaiting(true)
              }
            />
          ) : (
            <div className="paylayout">
              {screen === "ready" ||
              screen === "failed" ||
              screen === "canceled" ? (
                <Ready
                  {...props}
                  handoff={handoff}
                  countdown={countdown}
                  screen={screen}
                />
              ) : screen === "success" ? (
                <Success order={order} />
              ) : (
                <Result {...props} screen={screen} />
              )}
              <Summary order={order} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
