"use client";

import { useLoginTarget } from "@/components/require-session";
import { Recovery } from "@/components/forge/recovery";
import { PendingRows } from "@/components/forge/pending";
import { requireSuccess } from "@/lib/query-result";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/hooks/use-cart";
import { CartService } from "@/services/cart-service";
import { UserService } from "@/services/user-service";
import { OrderService } from "@/services/order-service";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  ChevronRight,
  LockKeyhole,
  Plus,
  ShieldCheck,
  StickyNote,
  Tag,
  Truck,
} from "lucide-react";
import { PaymentService } from "@/services/payment-service";
import type { Address } from "@/lib/types";
import type { CartResponse } from "@/services/cart-service";
import { toast } from "sonner";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { missingShippingFields } from "@/lib/address-validation";
import {
  readCheckoutAttempt,
  saveCheckoutAttempt,
  clearCheckoutAttempt,
  type CheckoutAttempt,
} from "@/lib/checkout-attempt";
import {
  hasCheckoutTotals,
  checkoutSummaryChanged,
} from "@/lib/checkout-summary";
import { CheckoutAvatar, PackageArt } from "@/components/forge/checkout-art";
import {
  AddressPicker,
  CheckoutSheet,
  NewAddress,
  OrderReview,
  PaymentPicker,
  Plastic,
  cardLabel,
  expiry,
  type Panel,
} from "@/components/forge/checkout-panels";
import {
  CheckoutFrame,
  CheckoutReceipt,
  Destination,
  shippingLabel,
  type ReceiptLine,
  CheckoutWaiting,
  CheckoutRecovery,
} from "@/components/forge/checkout-views";

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const login = useLoginTarget("/checkout", isAuthenticated);
  return <Checkout key={user?.id} login={login} />;
}
function Checkout({ login }: { login: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const [review, setReview] = useState<{
    totals: CartResponse["totals"];
    address: Address;
    email: string;
    lines: ReceiptLine[];
  } | null>(null);
  const [cardId, setCardId] = useState<string>();

  const {
    user,
    isAuthenticated,
    isEmailVerified,
    isLoading: authLoading,
  } = useAuth();
  const {
    items,
    acceptCheckout,
    setCoupon,
    isPending,
    isLoading: cartLoading,
    offline,
    isRefreshing,
    retry: reloadCart,
    totals,
    error: cartError,
  } = useCart({ inlineErrors: true });
  const summaryReady = hasCheckoutTotals(totals);
  const cartIssue = totals?.couponError || totals?.warnings?.[0]?.message;
  const [checkoutAttempt, setCheckoutAttempt] =
    useState<CheckoutAttempt | null>(null);
  const [recoveryLoaded, setRecoveryLoaded] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  useEffect(() => {
    if (!user?.id) return;
    try {
      setCheckoutAttempt(readCheckoutAttempt(sessionStorage, user.id));
      setRecoveryError(null);
    } catch {
      setRecoveryError(
        "Checkout recovery is unavailable. Check your orders before trying again. Browser storage must be enabled.",
      );
    } finally {
      setRecoveryLoaded(true);
    }
  }, [user?.id]);
  const submitting = useRef(false);

  const [addressId, setAddressId] = useState<string>("");
  const [selectedPaymentType, setSelectedPaymentType] = useState<
    "stripe" | "cod"
  >("stripe");
  const [couponCode, setCouponCode] = useState("");
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  // Fetch addresses
  const {
    data: addressesResponse,
    isLoading: loadingAddresses,
    isPaused: addressesPaused,
    error: addressError,
    refetch: reloadAddresses,
  } = useQuery({
    queryKey: ["addresses", user?.id],
    queryFn: () => UserService.getAddresses().then(requireSuccess),
    enabled: isAuthenticated && isEmailVerified,
  });

  const addresses = addressesResponse?.data || [];

  const cardQuery = useQuery({
    queryKey: ["stripe-payment-methods", user?.id],
    queryFn: () => PaymentService.getPaymentMethods().then(requireSuccess),
    enabled: isAuthenticated && isEmailVerified,
    retry: false,
  });
  const cards = (cardQuery.data?.data ?? []).filter(
    (m) => m.type === "card" && m.card,
  );
  const card =
    cardId === undefined ? cards[0] : cards.find((m) => m.id === cardId);
  const valid = addresses.filter((a) => !missingShippingFields(a).length);
  const selectedAddress = addressId
    ? addresses.find((a) => a.id === addressId)
    : (valid.find((a) => a.isDefault) ?? valid[0] ?? addresses[0]);
  const selectedAddressId = selectedAddress?.id;
  const missingFields = selectedAddress
    ? missingShippingFields(selectedAddress)
    : [];

  const qc = useQueryClient();
  const createOrder = useMutation({
    mutationKey: ["orders", "create"],
    scope: { id: "checkout" },
    mutationFn: OrderService.create,
    retry: false,
  });
  const coupon = useMutation({
    mutationFn: (code: string | undefined) => setCoupon(code),
    onSuccess: (_, code) => {
      setCouponCode("");
      toast.success(code ? "Coupon applied" : "Coupon removed");
    },
  });
  // Redirect if not authenticated or verified
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace(login);
      return;
    }

    if (!isEmailVerified) {
      router.replace("/verify-email?redirect=%2Fcheckout");
      return;
    }

    // Redirect if cart is empty
    if (
      !cartLoading &&
      recoveryLoaded &&
      !cartError &&
      items.length === 0 &&
      !isCreatingOrder &&
      !checkoutAttempt &&
      !recoveryError
    ) {
      router.push("/cart");
      return;
    }
  }, [
    checkoutAttempt,
    recoveryError,
    recoveryLoaded,
    authLoading,
    login,
    cartLoading,
    cartError,
    isAuthenticated,
    isEmailVerified,
    items.length,
    isCreatingOrder,
    router,
  ]);

  if ((offline || (addressesPaused && !addressesResponse)) &&
      !checkoutAttempt && !isCreatingOrder && !recoveryError) {
    return <Recovery kind="offline" retry={() => void (offline ? reloadCart() : reloadAddresses())} />;
  }

  // Show loading/redirect state while checking
  if (
    !user ||
    !isAuthenticated ||
    !isEmailVerified ||
    !recoveryLoaded ||
    (items.length === 0 && !cartError && !checkoutAttempt && !recoveryError)
  ) {
    return (
      <CheckoutWaiting
        message={
          authLoading || cartLoading || (isAuthenticated && !recoveryLoaded)
            ? "Checking your account and saved checkout…"
            : !isAuthenticated
              ? "Opening sign in to continue…"
              : !isEmailVerified
                ? "Opening email verification…"
                : "Returning to your loadout…"
        }
      />
    );
  }

  const currentLines = items.map(({ id, product, quantity }) => ({
    id,
    name: product.name,
    quantity,
    brand: product.brand,
    image: product.images[0],
    amount: totals?.items?.find((i) => i.product.id === id)?.lineTotal,
  }));
  const cod = selectedPaymentType === "cod";
  const busy =
    isPending() || coupon.isPending || isRefreshing || isCreatingOrder;
  const unavailable =
    cartError?.message ||
    cartIssue ||
    (!summaryReady || currentLines.some((l) => l.amount === undefined)
      ? "Refresh your bag to check the full order total."
      : undefined);
  const blocked =
    unavailable ||
    (busy
      ? "Updating your order…"
      : loadingAddresses
        ? "Checking addresses…"
        : addressError
          ? "Refresh your shipping addresses."
          : !selectedAddress
            ? "Choose a shipping address to continue."
            : missingFields.length
              ? "Complete your shipping address."
              : undefined);
  const changed =
    review &&
    (!summaryReady ||
      checkoutSummaryChanged(review.totals, totals) ||
      JSON.stringify(selectedAddress) !== JSON.stringify(review.address) ||
      review.email !== user?.email);

  const handleCreateOrder = async () => {
    if (submitting.current || isPending() || coupon.isPending) return;
    if (!user?.id || recoveryError) return;
    if (!checkoutAttempt && (!review || changed || blocked)) return;
    submitting.current = true;
    setIsCreatingOrder(true);
    setOrderError(null);

    try {
      let attempt = checkoutAttempt;
      if (!attempt) {
        // Read current server prices before committing. Do not overwrite another
        // tab's cart from this screen's stale snapshot.
        const fresh = requireSuccess(await CartService.get());
        const freshTotals = fresh.data?.totals;
        if (!hasCheckoutTotals(freshTotals) || !hasCheckoutTotals(totals)) {
          throw new Error(
            "Unable to confirm your full total. Refresh the cart and try again.",
          );
        }
        qc.setQueryData(["cart", user.id], fresh);
        if (freshTotals.couponError || freshTotals.warnings?.length) {
          throw new Error(
            freshTotals.couponError ||
              freshTotals.warnings?.[0]?.message ||
              "Please review your cart.",
          );
        }
        if (!review || checkoutSummaryChanged(review.totals, freshTotals)) {
          throw new Error(
            "Your cart or prices changed. Review the updated total, then place your order again.",
          );
        }
        attempt = {
          shippingAddressId: review.address.id,
          ...(note.trim() ? { customerNote: note.trim() } : {}),
          paymentMethod: selectedPaymentType,
          idempotencyKey: crypto.randomUUID(),
        };
        saveCheckoutAttempt(sessionStorage, user.id, attempt);
        setCheckoutAttempt(attempt);
      }
      // A retry uses the original payload even if the committed checkout emptied the cart.
      const paymentMethod = attempt.paymentMethod;
      const response = await createOrder.mutateAsync(attempt);

      if (response.error) {
        if (
          !checkoutAttempt &&
          [400, 409, 422].includes(response.error.status)
        ) {
          clearCheckoutAttempt(sessionStorage, user.id);
          setCheckoutAttempt(null);
        }
        setOrderError(response.error.message || "Failed to create order");
        setIsCreatingOrder(false);
        return;
      }

      // Redirect based on payment method
      const orderId = response.data?.id;
      if (!orderId)
        throw new Error("Unable to confirm the order. Please try again.");
      clearCheckoutAttempt(sessionStorage, user.id);
      setCheckoutAttempt(null);
      acceptCheckout();
      if (
        paymentMethod === "cod" ||
        response.data?.isPaid ||
        response.data?.status !== "pending"
      ) {
        router.push(`/orders/${orderId}?success=true`);
      } else {
        toast.success("Order created! Redirecting to payment...", {
          duration: 5000,
        });
        router.push(`/orders/${orderId}/payment`);
      }
    } catch (error) {
      setOrderError(
        error instanceof Error
          ? error.message
          : "An error occurred. Please try again.",
      );
      setIsCreatingOrder(false);
    } finally {
      submitting.current = false;
      close();
    }
  };

  if (isCreatingOrder && !sheetOpen)
    return <CheckoutWaiting message="Confirming your order…" />;
  if (cartError && !items.length && !checkoutAttempt && !recoveryError)
    return (
      <CheckoutFrame>
        <section className="co-group co-recovery">
          <p role="alert">{cartError.message}</p>
          <button className="orange" onClick={() => reloadCart()}>
            Retry cart
          </button>
        </section>
      </CheckoutFrame>
    );
  if ((checkoutAttempt || recoveryError) && !isCreatingOrder)
    return (
      <CheckoutRecovery
        error={recoveryError}
        orderError={orderError}
        pending={isCreatingOrder}
        onRetry={handleCreateOrder}
      />
    );

  function close() {
    // Retain the panel contents through the sheet's exit animation.
    setSheetOpen(false);
  }
  function open(next: Panel) {
    setOrderError(null);
    setOpener(
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null,
    );
    setPanel(next);
    setSheetOpen(true);
  }
  function chooseAddress(id: string) {
    setAddressId(id);
    close();
  }
  const action = (
    <button
      className="orange"
      disabled={!!blocked}
      aria-describedby={blocked ? "checkout-blocked" : undefined}
      onClick={() => {
        if (!selectedAddress || !summaryReady || blocked) return;
        setOrderError(null);
        setReview({
          address: selectedAddress,
          totals,
          lines: currentLines,
          email: user.email,
        });
        open("review");
      }}
    >
      Place order <ArrowRight className="ico" />
    </button>
  );
  const code = totals?.coupon?.code;
  return (
    <CheckoutFrame>
      <div className="co-grid">
        <div className="order-details">
          <section className="co-group">
            <div className="row split">
              <h2 className="display">Contact</h2>
              <button
                className="under"
                aria-label="Change contact"
                onClick={() => open("contact")}
              >
                Change
              </button>
            </div>
            <div className="row co-user">
              <CheckoutAvatar />
              <div>
                <strong className="co-name">{user.name}</strong>
                <p className="co-email">{user.email}</p>
              </div>
              <span className="verified row">
                <span>
                  <Check className="ico" />
                </span>
                Verified
              </span>
            </div>
          </section>

          <section className="co-group">
            <div className="row split">
              <h2 className="display">Shipping address</h2>
              {!loadingAddresses && !addressError && (
                <button
                  className="under"
                  aria-label={
                    addresses.length ? "Change shipping address" : "Add address"
                  }
                  onClick={() => open(addresses.length ? "shipping" : "add")}
                >
                  {addresses.length ? "Change" : "Add address"}
                </button>
              )}
            </div>
            <div className="co-destination row split">
              {loadingAddresses ? (
                <PendingRows count={1} label="Loading addresses…" />
              ) : addressError ? (
                <div role="alert">
                  {addressError.message}
                  <br />
                  <button className="under" onClick={() => reloadAddresses()}>
                    Retry addresses
                  </button>
                </div>
              ) : selectedAddress ? (
                <Destination address={selectedAddress} />
              ) : (
                <div>
                  <p>
                    {addresses.length
                      ? "Select a saved address."
                      : "Where should we send your order?"}
                  </p>
                  <button
                    className="under"
                    onClick={() => open(addresses.length ? "shipping" : "add")}
                  >
                    {addresses.length
                      ? "Choose address"
                      : "Add shipping address"}
                  </button>
                </div>
              )}
              <PackageArt />
            </div>
            {missingFields.length > 0 && (
              <p className="notice" role="alert">
                Missing {missingFields.join(", ")}.{" "}
                <Link href="/addresses?redirect=/checkout" className="under">
                  Edit address
                </Link>
              </p>
            )}
            <div className="co-shipping row">
              <Truck className="ico" />
              <span>Standard shipping</span>
              <b>{shippingLabel(summaryReady ? totals.shipping : undefined)}</b>
            </div>
          </section>

          <section className="co-group">
            <div className="row split">
              <h2 className="display">Payment</h2>
              <button
                className="under"
                aria-label="Change payment method"
                onClick={() => open("payment")}
              >
                Change
              </button>
            </div>
            <button
              className="co-pay row"
              aria-label="Select payment method"
              onClick={() => open("payment")}
            >
              {cod ? <Banknote size={45} /> : <Plastic method={card} />}
              <span>
                <strong>{cod ? "Cash on delivery" : cardLabel(card)}</strong>
                <small>
                  {cod
                    ? "Pay when your order arrives"
                    : card
                      ? expiry(card)
                      : "Secure payment with Stripe"}
                </small>
              </span>
              <ChevronRight className="ico" />
            </button>
            <p className="co-policy row">
              <LockKeyhole className="ico" />
              {cod
                ? "No online payment is required."
                : card
                  ? "Choose your final card on Stripe after placing your order."
                  : "Payment details are handled by Stripe."}
            </p>
          </section>

          <details className="co-notes">
            <summary className="row">
              <StickyNote className="ico" />
              Order note <span className="optional">(optional)</span>
              <span>
                <Plus className="ico" />
              </span>
            </summary>
            <textarea
              maxLength={180}
              rows={3}
              value={note}
              onChange={(e) => {
                setOrderError(null);
                setNote(e.target.value);
              }}
              aria-label="Order note"
              placeholder="E.g. Please use the side entrance."
            />
            <div className="co-length">{note.length} / 180</div>
          </details>
          <Link href="/cart" className="back" prefetch={false}>
            <ArrowLeft className="ico" />
            Back to bag
          </Link>
        </div>

        <CheckoutReceipt
          lines={currentLines}
          charges={summaryReady ? totals : undefined}
          code={code}
          action={action}
          safety={
            <>
              <ShieldCheck className="ico" />
              {cod ? "Pay on delivery" : "Secure checkout with Stripe"}
            </>
          }
        >
          <div className="co-code">
            {!code && (
              <form
                className="coupon"
                autoComplete="off"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!busy && couponCode.trim())
                    coupon.mutate(couponCode.trim());
                }}
              >
                <div className="row">
                  <span>
                    <Tag className="ico" />
                  </span>
                  <input
                    type="text"
                    aria-label="Promo code"
                    aria-invalid={coupon.isError}
                    aria-describedby={coupon.isError ? "promo-help promo-error" : "promo-help"}
                    placeholder="Promo code"
                    autoComplete="off"
                    spellCheck={false}
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(e.target.value);
                      if (coupon.isError) coupon.reset();
                    }}
                    disabled={busy}
                  />
                  <button disabled={busy || !couponCode.trim()}>
                    {coupon.isPending ? "Applying…" : "Apply"}
                  </button>
                </div>
                <div id="promo-help" className="code-footer">One promo code per order.</div>
              </form>
            )}
            {(code || totals?.couponError) && (
              <div className="code-footer">
                <div className="applied row">
                  {code ? (
                    <>
                      <Check className="ico" />
                      {code} applied
                    </>
                  ) : (
                    "Invalid promo code"
                  )}
                  <button
                    className="under"
                    disabled={busy}
                    onClick={() => coupon.mutate(undefined)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
            {coupon.error && (
              <p id="promo-error" className="co-error" role="alert">
                {coupon.error.message}
              </p>
            )}
            {orderError && (
              <p className="co-error" role="alert">
                {orderError}
              </p>
            )}
            {blocked && (
              <p className="co-error" id="checkout-blocked" role="status">
                {blocked}
              </p>
            )}
            {unavailable && (
              <button
                className="under"
                onClick={() => reloadCart()}
                disabled={busy}
              >
                Refresh cart
              </button>
            )}
          </div>
        </CheckoutReceipt>
      </div>

      <CheckoutSheet
        open={sheetOpen}
        opener={opener}
        panel={panel}
        pending={isCreatingOrder}
        close={close}
      >
        {panel === "contact" && (
          <>
            <p className="about">
              Order updates go to your verified account email.
            </p>
            <div className="review-part">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
            <div className="stack">
              <Link className="outline" href="/profile" prefetch={false}>
                Edit profile
              </Link>
              <button className="orange" onClick={close}>
                Done
              </button>
            </div>
          </>
        )}
        {panel === "shipping" && (
          <AddressPicker
            addresses={addresses}
            selected={selectedAddressId}
            select={chooseAddress}
            add={() => setPanel("add")}
          />
        )}
        {panel === "add" && (
          <NewAddress
            select={chooseAddress}
            back={() => (addresses.length ? setPanel("shipping") : close())}
          />
        )}
        {panel === "payment" && (
          <PaymentPicker
            cards={cards}
            failed={cardQuery.isError || (cardQuery.isPaused && !cardQuery.data)}
            selected={card?.id}
            cod={cod}
            select={(type, id) => {
              setSelectedPaymentType(type);
              setCardId(id);
              close();
            }}
          />
        )}
        {panel === "review" && review && (
          <OrderReview
            address={review.address}
            email={review.email}
            cod={cod}
            note={note.trim()}
            lines={review.lines}
            total={review.totals.total}
            disabled={
              changed
                ? "Your order changed. Go back and review the updated details."
                : blocked
            }
            confirm={handleCreateOrder}
            back={close}
          />
        )}
      </CheckoutSheet>
    </CheckoutFrame>
  );
}
