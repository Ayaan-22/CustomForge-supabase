"use client";
import Link from "next/link";
import { PendingRows } from "@/components/forge/pending";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Mail } from "lucide-react";
import {
  AccountLink,
  SectionTitle,
  VerificationStatus,
} from "@/components/forge/account-shell";
import { AccountOrder } from "@/components/forge/account-order";
import {
  CollectionContext,
  useCollectionActions,
  useListings,
} from "@/components/forge/collection-actions";
import { Buy, Favorite } from "@/components/forge/collection-products";
import { ProductImage } from "@/components/forge/product-image";
import { displayMoney, salePrice } from "@/lib/product-detail";
import { useAuth } from "@/lib/auth-context";
import { requireSuccess } from "@/lib/query-result";
import { OrderService } from "@/services/order-service";
import { UserService } from "@/services/user-service";
import { PaymentService } from "@/services/payment-service";

function Offline({ what }: { what: string }) {
  return <p className="problem">{what} will load when you reconnect.</p>;
}
function Retry({ what, retry }: { what: string; retry: () => void }) {
  return (
    <div role="alert" className="problem">
      Couldn’t load {what}.{" "}
      <button className="link" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
function Empty({ orders = false }: { orders?: boolean }) {
  return (
    <div className="empty">
      <h3 className="display">
        {orders ? "Nothing on the way yet." : "Save your next upgrade."}
      </h3>
      <p>
        {orders
          ? "Your first order will appear here."
          : "Tap the heart on a product to save it."}
      </p>
      <Link href="/products" className="primary">
        {orders ? "Shop gear" : "Find gear"}
        <ArrowRight className="ico" />
      </Link>
    </div>
  );
}
function LatestOrder({ owner }: { owner: string }) {
  const query = useQuery({
    queryKey: ["orders", "latest", owner],
    queryFn: () =>
      OrderService.list({ page: 1, limit: 1 }).then(requireSuccess),
  });
  const order = query.data?.data?.[0];
  return (
    <section className="account-section">
      <SectionTitle title="Latest order">
        <AccountLink href="/orders">All orders</AccountLink>
      </SectionTitle>
      {query.isPaused && !query.data ? (
        <Offline what="Your latest order" />
      ) : query.isLoading ? (
        <PendingRows count={1} label="Loading your latest order…" />
      ) : query.isError ? (
        <Retry what="your orders" retry={query.refetch} />
      ) : order ? (
        <AccountOrder order={order} />
      ) : (
        <Empty orders />
      )}
    </section>
  );
}
function Wishlist() {
  const actions = useCollectionActions();
  const { wishlist, loading, saved } = actions;
  const listings = useListings(saved.slice(0, 3));
  return (
    <section className="account-section">
      <SectionTitle title="Your wishlist">
        <AccountLink href="/wishlist">View wishlist</AccountLink>
      </SectionTitle>
      {wishlist.isPaused && !wishlist.data ? (
        <Offline what="Your wishlist" />
      ) : loading ? (
        <PendingRows count={1} label="Loading saved gear…" />
      ) : wishlist.isError ? (
        <Retry what="your wishlist" retry={wishlist.refetch} />
      ) : !listings.length ? (
        <Empty />
      ) : (
        <CollectionContext.Provider value={actions}>
          <div className="shelf">
            {listings.map(({ id, query, product: p }) => {
              if (!p)
                return (
                  <div key={id}>
                    {query.isPaused ? (
                      <Offline what="Product details" />
                    ) : query.isLoading ? (
                      <div className="pending" role="status">
                        Loading product…
                      </div>
                    ) : (
                      <Retry what="this product" retry={query.refetch} />
                    )}
                  </div>
                );
              const href = "/products/" + encodeURIComponent(p.id);
              return (
                <article className="gear" key={id}>
                  <Link className="itempic" href={href}>
                    <ProductImage
                      src={p.images[0] || "/gaming-component.jpg"}
                      width={392}
                      height={392}
                      sizes="(max-width: 800px) 46vw, 23vw"
                      alt={p.name}
                    />
                  </Link>
                  <Favorite product={p} />
                  <div className="maker">{p.brand}</div>
                  <Link className="product" href={href}>
                    {p.name}
                  </Link>
                  <div className="row split buy">
                    {displayMoney(salePrice(p))}
                    <Buy compact product={p} />
                  </div>
                </article>
              );
            })}
          </div>
        </CollectionContext.Provider>
      )}
    </section>
  );
}
function SavedDetails({ owner }: { owner: string }) {
  const addresses = useQuery({
    queryKey: ["addresses", owner],
    queryFn: () => UserService.getAddresses().then(requireSuccess),
  });
  const payments = useQuery({
    queryKey: ["stripe-payment-methods", owner],
    queryFn: () => PaymentService.getPaymentMethods().then(requireSuccess),
  });
  const address = addresses.data?.data?.find((a) => a.isDefault);
  const cards = payments.data?.data ?? [];
  return (
    <>
      <div>
        <h3>Default address</h3>
        {addresses.isPaused && !addresses.data ? (
          <Offline what="Your address" />
        ) : addresses.isError ? (
          <Retry what="addresses" retry={addresses.refetch} />
        ) : (
          <p>
            {addresses.isLoading
              ? "Loading…"
              : address
                ? [
                    address.address || address.line1,
                    address.line2,
                    address.city,
                    address.state,
                    address.postalCode,
                    address.country,
                  ]
                    .filter(Boolean)
                    .join(", ")
                : addresses.data?.data?.length
                  ? "No default address selected"
                  : "No shipping address saved"}
          </p>
        )}
        {addresses.isSuccess && !addresses.data.data?.length ? (
          <AccountLink href="/addresses?new=true">Add address</AccountLink>
        ) : (
          <AccountLink href="/addresses">Manage addresses</AccountLink>
        )}
      </div>
      <div className="payment-summary">
        <h3>Payment methods</h3>
        {payments.isPaused && !payments.data ? (
          <Offline what="Your cards" />
        ) : payments.isError ? (
          <Retry what="payment methods" retry={payments.refetch} />
        ) : (
          <p>
            {payments.isLoading
              ? "Loading…"
              : cards.length > 1
                ? cards.length + " saved cards"
                : cards[0]
                  ? cards[0].card.brand + " ending in " + cards[0].card.last4
                  : "No payment method saved"}
          </p>
        )}
        <AccountLink href="/payment-methods">Manage payments</AccountLink>
      </div>
    </>
  );
}
export default function Dashboard() {
  const { user, isEmailVerified } = useAuth();
  if (!user) return null;
  return (
    <>
      {isEmailVerified ? (
        <>
          <LatestOrder owner={user.id} />
          <Wishlist />
        </>
      ) : (
        <div className="tip alert">
          <Mail size={20} />
          <div>
            Verify your email to unlock checkout and see your orders, saved
            gear, addresses and payment methods. <VerificationStatus />
          </div>
        </div>
      )}
      <section className="account-section">
        <SectionTitle title="Account details">
          <AccountLink href="/profile/edit">Edit profile</AccountLink>
        </SectionTitle>
        <div className="details">
          <div>
            <h3>{user.name}</h3>
            <p>
              {user.email}
              <br />
              {user.phone || "No phone number"}
            </p>
            <VerificationStatus />
          </div>
          {isEmailVerified && <SavedDetails owner={user.id} />}
          <div>
            <h3>Security</h3>
            <p>
              {user.twoFactorEnabled === undefined
                ? "Two-factor status unconfirmed"
                : user.twoFactorEnabled
                  ? "Authenticator enabled"
                  : "Two-factor authentication is off"}
            </p>
            <AccountLink href="/profile/security">Manage security</AccountLink>
          </div>
        </div>
      </section>
    </>
  );
}
