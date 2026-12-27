import { measureActionBar } from "@/lib/mobile-bars";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { PendingRows, PendingSummary, SlowRequest } from "./pending";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, RefreshCw } from "lucide-react";
import type { Address, Order } from "@/lib/types";
import { displayMoney } from "@/lib/product-detail";
import { formatPrice } from "@/lib/format";
import { recordedAmount } from "@/lib/payment-presentation";
import { ProductImage } from "./product-image";
import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-commerce.css";
import "@/app/forge-checkout.css";

export function CheckoutFrame({
  children,
  done = false,
}: {
  children: ReactNode;
  done?: boolean;
}) {
  return (
    <div className="forge-bag checkout-ui bag-page checkout-page">
      <div className="gutter">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/" prefetch={false}>Home</Link>
          <ChevronRight className="ico" />
          <Link href="/cart" prefetch={false}>Shopping bag</Link>
          <ChevronRight className="ico" />
          <strong>{done ? "Confirmation" : "Checkout"}</strong>
        </nav>
        <div className="topline">
          <div className="title">
            <h1 className="display">
              <span className="co-heading">
                {done ? "Confirmed!" : "Checkout"}
              </span>
              <svg className="swoop" viewBox="0 0 300 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
                />
              </svg>
            </h1>
          </div>
          <nav className="steps row" aria-label="Checkout progress">
            <Link href="/cart" className="passed" prefetch={false}>
              <b>
                <Check className="ico" />
              </b>
              Bag
            </Link>
            <i />
            <span
              className={done ? "passed" : "current"}
              aria-current={done ? undefined : "step"}
            >
              <b>{done ? <Check className="ico" /> : 2}</b>Checkout
            </span>
            <i />
            <span
              className={done ? "current" : undefined}
              aria-current={done ? "step" : undefined}
            >
              <b>3</b>Confirmation
            </span>
          </nav>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CheckoutWaiting({ message }: { message: string }) {
  return (
    <CheckoutFrame>
      <div className="co-grid" aria-busy="true">
        <div className="co-group">
          <p role="status" className="progressing">
            {message}
          </p>
          <PendingRows label="Loading checkout" />
          <SlowRequest />
        </div>
        <PendingSummary />
      </div>
    </CheckoutFrame>
  );
}

export function CheckoutRecovery({
  error,
  orderError,
  pending,
  onRetry,
}: {
  error: string | null;
  orderError: string | null;
  pending: boolean;
  onRetry: () => void;
}) {
  return (
    <CheckoutFrame>
      <section className="co-group co-recovery">
        <h2 className="display">Check your order</h2>
        <p role="status">
          {error ||
            "We haven’t received confirmation yet. Check your orders or retry the same request with the original address, payment method and order note."}
        </p>
        {orderError && <p role="alert">{orderError}</p>}
        <div className="row">
          {!error && (
            <button className="orange" disabled={pending} onClick={onRetry}>
              <RefreshCw className="ico" />
              {pending ? "Checking order…" : "Retry original checkout"}
            </button>
          )}
          <Link className="outline" href="/orders" prefetch={false}>
            View orders
          </Link>
        </div>
      </section>
    </CheckoutFrame>
  );
}

export function Destination({ address: a }: { address: Address }) {
  return (
    <div className="co-location">
      <div className="row">
        <strong>{a.fullName}</strong>
        {(a.label || a.isDefault) && (
          <span className="co-label">{a.label || "Default"}</span>
        )}
      </div>
      <p>{a.address || [a.line1, a.line2].filter(Boolean).join(", ")}</p>
      <p>
        {[a.city, a.state].filter(Boolean).join(", ")} {a.postalCode}
        {a.country && ", " + a.country}
      </p>
      {a.phoneNumber && <p className="co-phone">{a.phoneNumber}</p>}
    </div>
  );
}

export type ReceiptLine = {
  id: string;
  name: string;
  quantity: number;
  brand?: string;
  image?: string;
  amount?: number;
};
type Charges = Pick<
  Order,
  "subtotal" | "shipping" | "discount" | "tax" | "total"
>;
const money = (n?: number) =>
  recordedAmount(n) ? formatPrice(n) : "Unavailable";
export const shippingLabel = (n?: number) => (n === 0 ? "Free" : money(n));
export function itemCount(lines: ReceiptLine[]) {
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return count + " " + (count === 1 ? "item" : "items");
}

export function CheckoutReceipt({
  lines,
  charges,
  code,
  children,
  action,
  safety,
}: {
  lines: ReceiptLine[];
  charges?: Charges;
  code?: string;
  children?: ReactNode;
  action?: ReactNode;
  safety?: ReactNode;
}) {
  const cta = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!cta.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.intersectionRatio >= 0.95),
      { threshold: 0.95, rootMargin: "-60px 0px 0px" },
    );
    observer.observe(cta.current);
    return () => observer.disconnect();
  }, []);
  const total = (
    <div className="subtotal row split">
      <span>Order total</span>
      <strong key={charges?.total} className="flash">
        {recordedAmount(charges?.total)
          ? formatPrice(charges.total)
          : "Unavailable"}
      </strong>
    </div>
  );
  return (
    <>
      <aside
        className="receipt co-bill"
        id="checkout-order-summary"
        aria-label="Order summary"
        data-visible={visible}
      >
        <div className="row split">
          <h2 className="display">Order summary</h2>
          <i className="slashes" />
        </div>
        <div className="row split co-edit">
          <span>{itemCount(lines)}</span>
          {action && (
            <Link href="/cart" className="under" prefetch={false}>
              Edit bag
            </Link>
          )}
        </div>
        <div className="co-lines">
          {lines.map((l) => {
            const href = "/products/" + encodeURIComponent(l.id);
            return (
              <div className="co-product" key={l.id}>
                <Link href={href} className="pic" aria-label={"View " + l.name} prefetch={false}>
                  <ProductImage
                    fill
                    sizes="74px"
                    src={l.image || "/gaming-component.jpg"}
                    alt=""
                  />
                </Link>
                <div>
                  <Link className="pname" href={href} prefetch={false}>
                    {l.name}
                  </Link>
                  <small>
                    Qty {l.quantity}
                    {l.brand && " · " + l.brand}
                  </small>
                </div>
                <b>
                  {recordedAmount(l.amount)
                    ? displayMoney(l.amount)
                    : "Unavailable"}
                </b>
              </div>
            );
          })}
        </div>
        {children}
        <dl className="bill" aria-live="polite">
          <div className="row split">
            <dt>Subtotal</dt>
            <dd>{money(charges?.subtotal)}</dd>
          </div>
          {!!charges?.discount && (
            <div className="row split saved">
              <dt>Discount {code}</dt>
              <dd>−{money(charges.discount)}</dd>
            </div>
          )}
          <div className="row split">
            <dt>Shipping</dt>
            <dd>{shippingLabel(charges?.shipping)}</dd>
          </div>
          <div className="row split">
            <dt>Tax</dt>
            <dd>{money(charges?.tax)}</dd>
          </div>
        </dl>
        <div className="cut" />
        {total}
        {action && (
          <>
            <div ref={cta}>{action}</div>
            <div className="safety row">{safety}</div>
          </>
        )}
      </aside>
      {action && (
        <div ref={measureActionBar} className="bag-mobile" aria-label="Mobile checkout">
          {total}
          {action}
        </div>
      )}
    </>
  );
}

export function CheckoutConfirmation({ order }: { order: Order }) {
  const lines = order.items.map((i) => ({
    id: i.productId,
    name: i.name || "Product",
    image: i.image,
    quantity: i.quantity,
    amount: recordedAmount(i.price) ? i.price * i.quantity : undefined,
  }));
  return (
    <CheckoutFrame done>
      <div className="co-grid">
        <section className="co-done" aria-live="polite">
          <div className="stamp">
            <Check className="ico" />
          </div>
          <h2 className="display">Thanks for your order!</h2>
          <p>
            Order <b>#{order.id}</b> · {itemCount(lines)}
          </p>
          <div className="delivery">
            {order.address && (
              <div className="review-part">
                <div className="caps">Deliver to</div>
                <Destination address={order.address} />
              </div>
            )}
            <div className="review-part">
              <div className="caps">Payment method</div>
              {order.paymentMethod === "cod"
                ? "Cash on delivery"
                : order.paymentMethod === "stripe"
                  ? "Paid with Stripe"
                  : "Paid"}
            </div>
            {order.customerNote && (
              <div className="review-part">
                <div className="caps">Order note</div>
                {order.customerNote}
              </div>
            )}
          </div>
          <div className="row co-links">
            <Link className="orange" href={"/orders/" + order.id}>
              Order details <ArrowRight className="ico" />
            </Link>
            <Link href="/products" className="outline" prefetch={false}>
              Keep shopping
            </Link>
          </div>
        </section>
        <CheckoutReceipt lines={lines} charges={order} />
      </div>
    </CheckoutFrame>
  );
}
