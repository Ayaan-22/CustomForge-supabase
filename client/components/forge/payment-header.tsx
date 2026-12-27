import Link from "next/link";
import Image from "next/image";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ShieldCheck,
} from "lucide-react";
import type { Order } from "@/lib/types";
import { orderDate } from "@/lib/order-history";
import type {
  PaymentPresentation,
  paymentCountdown,
} from "@/lib/payment-presentation";
import { PaymentLock } from "./payment-lock";

export type PaymentScreen =
  | PaymentPresentation
  | "opening"
  | "verifying"
  | "pending"
  | "success"
  | "canceled"
  | "failed";
export type Countdown = ReturnType<typeof paymentCountdown>;

const headings: Record<PaymentScreen, [string, string, string]> = {
  ready: [
    "One last step.",
    "Your order is saved. Complete payment on Stripe.",
    "Order saved",
  ],
  opening: [
    "Opening Stripe.",
    "We’re getting your checkout ready.",
    "Opening checkout",
  ],
  verifying: [
    "Welcome back.",
    "We’re checking the payment for your order.",
    "Checking payment",
  ],
  pending: [
    "Still checking.",
    "We’re waiting for payment confirmation.",
    "Still confirming",
  ],
  canceled: [
    "You’re back.",
    "You left Stripe before we could confirm payment.",
    "Left checkout",
  ],
  success: [
    "Order confirmed.",
    "Your payment is confirmed. You can now follow your order.",
    "Payment confirmed",
  ],
  confirmed: [
    "Already paid.",
    "Payment is confirmed for this order.",
    "Payment confirmed",
  ],
  review: [
    "Payment review.",
    "We received your payment and need to review it.",
    "Payment review",
  ],
  expired: [
    "Time’s up.",
    "The payment window for this order has ended.",
    "Window ended",
  ],
  closed: [
    "Checkout closed.",
    "View your order for the latest status.",
    "Checkout closed",
  ],
  delivery: [
    "Pay on delivery.",
    "You chose cash on delivery for this order.",
    "Order placed",
  ],
  "missing-total": [
    "Total unavailable.",
    "We need a confirmed total before opening checkout.",
    "Total unavailable",
  ],
  failed: [
    "Let’s try again.",
    "Your order is saved, but Stripe Checkout didn’t open.",
    "Checkout failed",
  ],
  unavailable: [
    "Payment unavailable.",
    "Check your saved order for more information.",
    "Unavailable",
  ],
};

export function PaymentHeader({
  order,
  screen,
  countdown,
}: {
  order: Order;
  screen: PaymentScreen;
  countdown: Countdown;
}) {
  const date = orderDate(order.createdAt);
  const [day, year] = date?.label.split(", ") ?? [];
  const ref = order.id.slice(0, 8).toUpperCase();
  const [title, copy, status] =
    order.status === "cancelled" && screen === "closed"
      ? [
          "Order cancelled.",
          "This order is closed. No payment is due.",
          "Order cancelled",
        ]
      : headings[screen];
  const done = ["confirmed", "success", "delivery"].includes(screen);
  const step = done ? 2 : 1;
  const timed =
    countdown && ["ready", "opening", "canceled", "failed"].includes(screen);
  const StatusIcon = done
    ? CheckCircle2
    : screen === "review"
      ? ShieldCheck
      : Clock;
  return (
    <>
      <nav className="crumb row" aria-label="Breadcrumb">
        <Link href="/" prefetch={false}>Home</Link>
        <ChevronRight className="ico" />
        <Link href="/orders" prefetch={false}>
          Orders
        </Link>
        <ChevronRight className="ico" />
        <Link href={"/orders/" + encodeURIComponent(order.id)} prefetch={false}>
          #{ref}
        </Link>
        <ChevronRight className="ico" />
        <strong>{screen === "success" ? "Confirmation" : "Payment"}</strong>
      </nav>
      <section className="banner payhero night">
        <Image
          src="/workshop/keyboard.webp"
          width={1050}
          height={480}
          sizes="60vw"
          priority
          className="scene"
          alt=""
        />
        {screen === "success" ? (
          <Image
            src="/workshop/parcel.svg"
            className="package"
            alt=""
            priority
            width={360}
            height={218}
          />
        ) : (
          <PaymentLock />
        )}
        <div className={"headline" + (title.length > 13 ? " longer" : "")}>
          <div className="kicker">
            Order #{ref}
            {date && (
              <span>
                ·{" "}
                <time dateTime={date.iso}>
                  {day}
                  {year && <span className="year">, {year}</span>}
                </time>
              </span>
            )}
          </div>
          <h1 className="display">
            {title}
            <svg className="swoop" viewBox="0 0 300 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
              />
            </svg>
          </h1>
          <p>{copy}</p>
        </div>
      </section>
      <div className="row journey">
        <ol aria-label="Checkout progress">
          {["Order", "Payment", "Confirmation"].map((name, i) => (
            <li
              key={name}
              className={
                done || i < step ? "complete" : i > step ? "later" : ""
              }
              aria-current={step === i ? "step" : undefined}
            >
              <span>
                {done || i < step ? <Check className="ico" /> : i + 1}
              </span>
              <div>
                {name}
                {i === 0 && <span className="steplong"> placed</span>}
              </div>
            </li>
          ))}
        </ol>
        {timed && countdown ? (
          <div className={"row timer" + (countdown.urgent ? " urgent" : "")}>
            <Clock className="ico" />
            Time to pay{" "}
            <b role="timer" suppressHydrationWarning>
              {countdown.label}
            </b>
          </div>
        ) : (
          <div className={"row timer" + (done ? " success" : "")}>
            <StatusIcon className="ico" />
            {status}
          </div>
        )}
      </div>
    </>
  );
}
