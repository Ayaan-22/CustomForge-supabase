"use client";
import { measureActionBar } from "@/lib/mobile-bars";
import { useEffect, useRef, useState } from "react";
import { Recovery } from "@/components/forge/recovery";
import { PendingSummary } from "@/components/forge/pending";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  LockKeyhole,
  Plus,
  Tag,
  Truck,
} from "lucide-react";
import {
  BagFeedback,
  BagItem,
  BagTotal,
  BagStatus,
  BagIssues,
  CheckoutAction,
} from "@/components/forge/bag-items";
import { BagSuggestions } from "@/components/forge/bag-suggestions";
import {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  useShoppingBag,
  type ShoppingBagState,
} from "@/hooks/use-shopping-bag";
import { displayMoney } from "@/lib/product-detail";
import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-commerce.css";

function ClearBag({ bag }: { bag: ShoppingBagState }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="under destructive" disabled={bag.busy}>
          Clear bag
        </button>
      </SheetTrigger>
      <SheetContent className="forge-bag bag-sheet">
        <div className="drawtop">
          <SheetTitle className="display">Clear your bag?</SheetTitle>
        </div>
        <div className="drawbody">
          <SheetDescription className="about">
            Remove {bag.count} {bag.count === 1 ? "item" : "items"} from your
            bag? Your wishlist will stay as it is.
          </SheetDescription>
          <div className="stack">
            <SheetClose asChild>
              <button
                className="black"
                disabled={bag.busy || !bag.count}
                onClick={() => bag.remove()}
              >
                Clear bag
              </button>
            </SheetClose>
            <SheetClose asChild>
              <button className="outline">Keep shopping bag</button>
            </SheetClose>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Summary({ bag }: { bag: ShoppingBagState }) {
  const { confirmed, subtotal, savings, count } = bag;
  const checkout = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!checkout.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.intersectionRatio >= 0.95),
      { rootMargin: "-60px 0px 0px", threshold: 0.95 },
    );
    observer.observe(checkout.current);
    return () => observer.disconnect();
  }, []);
  return (
    <aside className="side" aria-label="Order summary">
      <div className="receipt" data-visible={visible}>
        <div className="row split">
          <h2 className="display">Order summary</h2>
          <i className="slashes" />
        </div>
        <dl className="bill">
          <div className="row split">
            <dt>Items ({count})</dt>
            <dd>{displayMoney(subtotal + savings)}</dd>
          </div>
          {savings > 0 && (
            <div className="row split saved">
              <dt>Product savings</dt>
              <dd>−{displayMoney(savings)}</dd>
            </div>
          )}
          {confirmed && confirmed.discount > 0 && (
            <div className="row split saved">
              <dt>Coupon discount {confirmed.coupon?.code}</dt>
              <dd>−{displayMoney(confirmed.discount)}</dd>
            </div>
          )}
          <div className="row split">
            <dt>Shipping</dt>
            {confirmed ? (
              <dd>{displayMoney(confirmed.shipping)}</dd>
            ) : (
              <dd className="muted">At checkout</dd>
            )}
          </div>
          <div className="row split">
            <dt>Tax</dt>
            {confirmed ? (
              <dd>{displayMoney(confirmed.tax)}</dd>
            ) : (
              <dd className="muted">At checkout</dd>
            )}
          </div>
        </dl>
        <div className="cut" />
        <BagTotal bag={bag} />
        <BagIssues bag={bag} />
        <div ref={checkout}>
          <CheckoutAction bag={bag} />
        </div>
        <div className="safety row">
          <LockKeyhole className="ico" /> Secure checkout with Stripe
        </div>
      </div>
      <div className="help">
        <details>
          <summary>
            <Tag className="ico" />
            Have a promo code?
            <Plus className="ico" />
          </summary>
          <p>Enter your code at checkout to see the discount before you pay.</p>
        </details>
        <details>
          <summary>
            <Truck className="ico" />
            Shipping &amp; taxes
            <Plus className="ico" />
          </summary>
          <p>
            {confirmed
              ? "Shipping and tax are included in the order total above."
              : "Sign in at checkout to see shipping, tax and your full order total."}{" "}
            Prices and availability are checked again before you place your
            order.
          </p>
        </details>
      </div>
    </aside>
  );
}

export default function CartPage() {
  const bag = useShoppingBag();
  if (bag.offline)
    return <Recovery kind="offline" retry={() => void bag.retry()} />;
  const ready = !bag.isLoading && !bag.error && !!bag.items.length;
  return (
    <div className="forge-bag bag-page">
      <div className="gutter">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/" prefetch={false}>Home</Link>
          <ChevronRight className="ico" />
          <Link href="/products" prefetch={false}>Shop all</Link>
          <ChevronRight className="ico" />
          <strong>Shopping bag</strong>
        </nav>
        <div className="topline">
          <div className="title">
            <h1 className="display">
              Your bag
              <svg className="swoop" viewBox="0 0 300 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
                />
              </svg>
            </h1>
            {!bag.isLoading && !bag.error && (
              <span className="tally">({bag.count})</span>
            )}
          </div>
          {ready && (
            <nav className="steps row" aria-label="Checkout progress">
              <span className="current" aria-current="step">
                <b>1</b>Bag
              </span>
              <i />
              <span>
                <b>2</b>Checkout
              </span>
              <i />
              <span>
                <b>3</b>Confirmation
              </span>
            </nav>
          )}
        </div>
        {bag.isLoading ? (
          <div className="bag-grid">
            <BagStatus bag={bag} />
            <PendingSummary />
          </div>
        ) : ready ? (
          <div className="bag-grid">
            <section
              className="lines"
              aria-label="Products in your cart"
              aria-busy={bag.busy}
            >
              <BagFeedback bag={bag} />
              <div className="cols caps">
                <span>Product</span>
                <span>Quantity</span>
                <span>Total</span>
              </div>
              {bag.lines.map((line) => (
                <BagItem key={line.id} line={line} bag={bag} />
              ))}
              <div className="row split afterlist">
                <Link href="/products" className="back" prefetch={false}>
                  <ArrowLeft className="ico" />
                  Continue shopping
                </Link>
                <ClearBag bag={bag} />
              </div>
            </section>
            <Summary bag={bag} />
          </div>
        ) : (
          <>
            <BagFeedback bag={bag} />
            <BagStatus bag={bag} />
          </>
        )}
        {!bag.isLoading && !bag.error && <BagSuggestions bag={bag} />}
      </div>
      <section className="night banner">
        <div className="gutter">
          <h2 className="display">Will it all fit?</h2>
          <p>Check the parts in your build before you head to checkout.</p>
          <Link className="orange" href="/pc-builder" prefetch={false}>
            Open PC builder <ArrowUpRight className="ico" />
          </Link>
        </div>
      </section>
      {ready && (
        <div ref={measureActionBar} className="bag-mobile" aria-label="Cart checkout action">
          <BagTotal bag={bag} />
          <CheckoutAction bag={bag} />
        </div>
      )}
    </div>
  );
}
