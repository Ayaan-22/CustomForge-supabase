"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoaderCircle, RotateCw } from "lucide-react";
import { StateTitle } from "./recovery";

export function PendingBar() {
  return <span className="forge-progress" aria-hidden="true" />;
}

export function SlowRequest({ retry }: { retry?: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  if (!slow) return null;
  return (
    <div className="forge-slow" role="status">
      <b>Still loading.</b> The store is taking longer than usual.
      {retry && (
        <button type="button" onClick={retry}>
          <RotateCw size={16} aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}

export function ProductPlaceholder() {
  return (
    <div className="forge-ghost-card" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

export function PendingRows({
  count = 3,
  label,
}: {
  count?: number;
  label: string;
}) {
  return (
    <div className="forge-ghost-rows" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) => (
        <div className="forge-ghost-line" key={i} aria-hidden="true">
          <i />
          <span>
            <i />
            <i />
          </span>
          <i />
        </div>
      ))}
    </div>
  );
}

export function PendingSummary() {
  return (
    <div className="pending-summary" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

const headings = {
  home: "What’s your next build?",
  catalog: "Find your gear.",
  product: "Product details",
  builder: "Build your PC.",
  cart: "Shopping bag.",
  checkout: "Checkout.",
  wishlist: "Wishlist.",
  compare: "Compare gear.",
  account: "My account.",
  orders: "Order history.",
  order: "Order details.",
  payment: "Payment.",
  access: "Welcome back.",
  verify: "Checking payment.",
  store: "Loading the store.",
};

export function PagePending({
  view,
  message,
  retry,
  children,
}: {
  view: keyof typeof headings;
  message?: string;
  retry?: () => void;
  children?: React.ReactNode;
}) {
  const title = headings[view];
  const status = message || "Loading " + title.toLowerCase();
  const shelf = ["home", "catalog", "wishlist", "compare"].includes(view);
  const banner = view === "home" || view === "catalog";
  const checking = view === "access" || view === "verify";
  return (
    <section className="forge-pending" aria-busy="true">
      <PendingBar />
      {banner && (
        <div className={"pending-banner " + view}>
          <StateTitle>{title}</StateTitle>
        </div>
      )}
      <div className="pending-inset">
        {!banner && view !== "product" && <StateTitle>{title}</StateTitle>}
        {checking ? (
          <>
            <div className="pending-status" role="status">
              <LoaderCircle className="animate-spin" aria-hidden />
              {message ||
                (view === "verify"
                  ? "Waiting for payment confirmation…"
                  : "Checking your session…")}
            </div>
            {view === "verify" && (
              <Link href="/orders">View order history</Link>
            )}
          </>
        ) : (
          <>
            {(shelf || view === "product") && (
              <span role="status" className="sr-only">
                {status}
              </span>
            )}
            {shelf ? (
              <div className="pending-shelf">
                {Array.from({ length: view === "catalog" ? 6 : 3 }, (_, i) => (
                  <ProductPlaceholder key={i} />
                ))}
              </div>
            ) : view === "product" ? (
              <div className="pending-product" aria-hidden="true">
                <i />
                <div>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            ) : (
              <div className="pending-columns">
                <PendingRows
                  count={view === "checkout" ? 4 : 3}
                  label={status}
                />
                <PendingSummary />
              </div>
            )}
          </>
        )}
        {children}
        <SlowRequest retry={retry} />
      </div>
    </section>
  );
}
