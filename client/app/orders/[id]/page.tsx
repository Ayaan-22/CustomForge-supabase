"use client";
import "../../forge-bag.css";
import "../../forge-order-detail.css";
import { PagePending } from "@/components/forge/pending";
import { Recovery } from "@/components/forge/recovery";
import { CheckoutConfirmation } from "@/components/forge/checkout-views";
import {
  PaymentAccess,
  PaymentExperience,
} from "@/components/forge/payment-experience";
import Link from "next/link";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { OrderService } from "@/services/order-service";
import { OrderPaymentAction } from "@/components/order-payment-action";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Ban,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { RequestError, requireSuccess } from "@/lib/query-result";
import { OrderTimeline } from "@/components/forge/order-timeline";
import { Invoice } from "@/components/forge/invoice";
import {
  OrderActionDialog,
  type OrderAction,
} from "@/components/forge/order-action-dialog";
import {
  OrderPhoto,
  OrderTotals,
  PaymentRecord,
  ShippingAddress,
  amount,
  itemCount,
} from "@/components/forge/order-record";
import {
  hasInvoicePricing,
  orderActionEligibility,
  orderNeedsPaymentReview,
  orderProgress,
  recordedLineTotal,
} from "@/lib/order-detail";
import { orderDate } from "@/lib/order-history";

export default function OrderDetailsPage() {
  const orderId = useParams().id as string;
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  const [action, setAction] = useState<OrderAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reviewRequired, setReviewRequired] = useState(false);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const actionTrigger = useRef<HTMLButtonElement | null>(null);

  // The return URL alone is never proof of payment.
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      setShowSuccessBanner(true);
      const timer = setTimeout(() => setShowSuccessBanner(false), 10000);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const query = useQuery({
    queryKey: ["orders", orderId],
    queryFn: () => OrderService.get(orderId).then(requireSuccess),
    refetchInterval: (state) =>
      searchParams.get("success") === "true" &&
      state.state.data?.data?.paymentMethod !== "cod" &&
      !state.state.data?.data?.isPaid &&
      state.state.dataUpdateCount < 12
        ? 5000
        : state.state.data?.data?.paymentMethod === "stripe" &&
            state.state.data.data.isPaid === false &&
            ["pending", "processing"].includes(state.state.data.data.status)
          ? 30_000
          : false,
  });
  const order = query.data?.data;

  async function actionConfirmed(message: string) {
    // Acknowledged mutations still refresh the authoritative order record.
    await queryClient.invalidateQueries({ queryKey: ["orders"] });
    setAction(null);
    setActionError(null);
    setReviewRequired(false);
    toast.success(message);
  }
  function actionFailed(error: Error) {
    setActionError(error.message);
    setReviewRequired(true);
    toast.error(error.message);
  }
  const cancelOrderMutation = useMutation({
    mutationFn: () => OrderService.cancel(orderId).then(requireSuccess),
    retry: false,
    onSuccess: () => actionConfirmed("Order cancelled successfully"),
    onError: actionFailed,
  });
  const returnOrderMutation = useMutation({
    mutationFn: () => OrderService.return(orderId).then(requireSuccess),
    retry: false,
    onSuccess: () => actionConfirmed("Return request submitted successfully"),
    onError: actionFailed,
  });
  const actionPending =
    cancelOrderMutation.isPending || returnOrderMutation.isPending;

  async function confirmAction() {
    if (
      !order ||
      !action ||
      submitting.current ||
      actionPending ||
      query.isFetching ||
      query.isError ||
      reviewRequired
    )
      return;
    const eligibility = orderActionEligibility(order);
    if (action === "cancel" ? !eligibility.canCancel : !eligibility.canReturn)
      return;
    submitting.current = true;
    setActionError(null);
    try {
      if (action === "cancel") await cancelOrderMutation.mutateAsync();
      else await returnOrderMutation.mutateAsync();
    } catch {
      // The mutation retains the dialog, reports the error, and requires a status refresh.
    } finally {
      submitting.current = false;
    }
  }
  async function refreshActionStatus() {
    const refreshed = await query.refetch();
    if (!refreshed.isError && refreshed.data?.data) {
      setReviewRequired(false);
      setActionError(null);
    }
  }

  const success = searchParams.get("success") === "true";
  const canceled = searchParams.get("canceled") === "true";
  if (query.isPaused && !order)
    return <Recovery kind="offline" retry={() => void query.refetch()} />;
  if (query.error instanceof RequestError && query.error.status === 403)
    return <Recovery kind="forbidden" />;
  if (query.isLoading)
    return <PagePending view={success ? "verify" : "order"} />;
  if (success && query.isError && !order) {
    return (
      <PaymentAccess
        orderId={orderId}
        loading={false}
        checking={query.isFetching}
        refresh={() => query.refetch()}
        unconfirmed
      />
    );
  }
  if ((success || canceled) && order?.paymentMethod === "stripe") {
    if (query.isError) {
      return (
        <PaymentAccess
          orderId={orderId}
          loading={false}
          checking={query.isFetching}
          error={query.error.message}
          unconfirmed={success}
          refresh={() => query.refetch()}
        />
      );
    }
    return (
      <PaymentExperience
        key={order.id}
        order={order}
        checking={query.isFetching}
        refresh={() => query.refetch()}
        returned={success ? "success" : "canceled"}
      />
    );
  }
  if (!order) {
    const missing =
      query.error instanceof RequestError && query.error.status === 404;
    return (
      <div className="forge-bag order-ui">
        <section className="order-state gutter" role="alert">
          <div className="kicker">My orders</div>
          <h1 className="display">
            {missing
              ? "We couldn’t find this order."
              : "Let’s reconnect your order."}
          </h1>
          <p>{query.error?.message || "Order details could not be loaded."}</p>
          <div className="ctas">
            <button
              className="primary"
              disabled={query.isFetching}
              onClick={() => query.refetch()}
            >
              <RefreshCw className="ico" />
              {query.isFetching ? "Refreshing…" : "Retry order details"}
            </button>
            <Link className="secondary" href="/orders" prefetch={false}>
              View my orders
            </Link>
          </div>
        </section>
      </div>
    );
  }
  const { canCancel, canReturn } = orderActionEligibility(order);
  const placedDate = orderDate(order.createdAt);
  const ref = order.id.slice(0, 8).toUpperCase();
  const url = "/orders/" + encodeURIComponent(order.id);
  const exportReady = hasInvoicePricing(order);
  const paymentReview = orderNeedsPaymentReview(order);
  const stopped =
    paymentReview ||
    ["cancelled", "returned", "refunded"].includes(order.status);
  if (
    success &&
    !query.isError &&
    !stopped &&
    (order.isPaid || order.paymentMethod === "cod")
  )
    return <CheckoutConfirmation order={order} />;
  const invoice = searchParams.get("view") === "invoice" && exportReady;
  const { title, description, isReturn } = orderProgress(order);
  const refresh = (
    <button
      className="link"
      disabled={query.isFetching || actionPending}
      onClick={() => query.refetch()}
    >
      <RefreshCw className="ico" />
      {query.isFetching ? "Checking…" : "Refresh order"}
    </button>
  );
  return (
    <div className="forge-bag order-ui">
      <div className="gutter" key={invoice ? "invoice" : "details"}>
        {query.isError && (
          <div className="tip alert" role="alert">
            <AlertCircle />
            <div>
              <strong>The latest status could not be refreshed.</strong>
              <p>
                The last loaded record is shown. Refresh before taking an order
                action.
              </p>
              {refresh}
            </div>
          </div>
        )}
        {exportReady && <Invoice order={order} visible={invoice} />}
        {!invoice && (
          <div className="order-body">
            <nav className="crumb row" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <ChevronRight className="ico" />
              <Link href="/profile">My account</Link>
              <ChevronRight className="ico" />
              <Link href="/orders" prefetch={false}>
                Orders
              </Link>
              <ChevronRight className="ico" />
              <strong>#{ref}</strong>
            </nav>
            {showSuccessBanner && success && !stopped && !query.isError && (
              <div className="tip" role="status">
                <ShieldCheck />
                Order received. We’re checking your payment.
              </div>
            )}
            {paymentReview && (
              <div className="tip alert" role="status">
                <AlertCircle />
                <div>
                  <strong>Payment needs review</strong>
                  <p>
                    Payment was received after the reservation ended. Contact
                    store support with your order number.
                  </p>
                </div>
              </div>
            )}
            {searchParams.get("canceled") === "true" && !order.isPaid && (
              <div className="tip" role="status">
                <ShieldCheck />
                You returned from checkout. Check the latest status below before
                continuing payment.
              </div>
            )}
            <section className="banner night">
              <Image
                className="scene"
                src="/workshop/keyboard.webp"
                width={1050}
                height={480}
                alt=""
                priority
                sizes="60vw"
              />
              <Image
                className="package"
                src="/workshop/parcel.svg"
                width={360}
                height={218}
                alt=""
                priority
              />
              <div
                className={"headline" + (title.length > 13 ? " longer" : "")}
              >
                <div className="kicker">
                  Order #{ref}
                  <span>
                    ·{" "}
                    {placedDate ? (
                      <time dateTime={placedDate.iso}>{placedDate.label}</time>
                    ) : (
                      "Date not recorded"
                    )}
                  </span>
                </div>
                <h1 className="display" ref={heading} tabIndex={-1}>
                  {title}
                  <svg
                    className="swoop"
                    viewBox="0 0 300 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="currentColor"
                      d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
                    />
                  </svg>
                </h1>
                <p>{description}</p>
              </div>
            </section>
            <OrderTimeline
              order={order}
              open={tracking}
              onToggle={() => {
                setTracking(!tracking);
                setRefreshed(false);
              }}
              checking={query.isFetching || actionPending}
              refreshed={refreshed && !query.isError}
              onRefresh={async () => {
                const updated = await query.refetch();
                setRefreshed(!updated.isError);
              }}
            />
            <div className="layout">
              <section className="items">
                <div className="heading row split">
                  <h2 className="display">Your gear</h2>
                  <span className="caption">{itemCount(order)}</span>
                </div>
                <ul>
                  {order.items.map((item, i) => {
                    const name = item.name || "Item " + (i + 1);
                    return (
                      <li className="item" key={item.productId + "-" + i}>
                        <span className="picture">
                          <OrderPhoto item={item} />
                        </span>
                        <div>
                          <strong>
                            {item.productId ? (
                              <Link
                                href={
                                  "/products/" +
                                  encodeURIComponent(item.productId)
                                }
                                prefetch={false}
                                aria-label={"View current listing for " + name}
                              >
                                {name}
                                <ArrowUpRight size={14} />
                              </Link>
                            ) : (
                              name
                            )}
                          </strong>
                          <p className="caption">
                            {amount(item.price)} each · Qty {item.quantity}
                          </p>
                        </div>
                        <b>{amount(recordedLineTotal(item))}</b>
                      </li>
                    );
                  })}
                </ul>
                {!order.items.length && (
                  <p className="caption">
                    No line items were included in this order record.
                  </p>
                )}
                <div className="addresses">
                  <div>
                    <h3 className="row">
                      <MapPin className="ico" />
                      Shipping address
                    </h3>
                    <ShippingAddress order={order} />
                  </div>
                  <div>
                    <h3 className="row">
                      <CreditCard className="ico" />
                      Payment
                    </h3>
                    <PaymentRecord order={order} />
                  </div>
                </div>
                {order.customerNote && (
                  <div className="note">
                    <h3 className="row">
                      <FileText className="ico" />
                      Order note
                    </h3>
                    <p>{order.customerNote}</p>
                  </div>
                )}
              </section>
              <aside>
                <div className="summary">
                  <h2 className="display">Order summary</h2>
                  <OrderTotals order={order} />
                  <div className="ctas">
                    {!query.isError && <OrderPaymentAction order={order} />}
                    {exportReady ? (
                      <Link
                        className="primary invoice-link"
                        href={url + "?view=invoice"}
                        prefetch={false}
                      >
                        <FileText className="ico" />
                        View invoice
                      </Link>
                    ) : (
                      <div className="tip alert">
                        <AlertCircle size={18} />
                        <div>
                          Pricing is incomplete. Printing and downloading an
                          invoice are unavailable.{refresh}
                        </div>
                      </div>
                    )}
                    {(canCancel || canReturn) && (
                      <button
                        type="button"
                        className="secondary"
                        disabled={
                          actionPending || query.isFetching || query.isError
                        }
                        onClick={(e) => {
                          actionTrigger.current = e.currentTarget;
                          setAction(canCancel ? "cancel" : "return");
                          // Fulfillment can change while the details page is open.
                          void refreshActionStatus();
                        }}
                      >
                        {canCancel ? (
                          <>
                            <Ban className="ico" />
                            Cancel order
                          </>
                        ) : (
                          <>
                            <Undo2 className="ico" />
                            Request return
                          </>
                        )}
                      </button>
                    )}
                    {isReturn && (
                      <button
                        className="secondary"
                        onClick={() => {
                          setTracking(true);
                          document
                            .getElementById("order-tracking")
                            ?.scrollIntoView({ block: "start" });
                        }}
                      >
                        <Undo2 className="ico" />
                        View return status
                      </button>
                    )}
                    {actionError && (
                      <p className="caption alerttext" role="status">
                        The last request needs review. Check its status before
                        retrying.
                      </p>
                    )}
                  </div>
                  {!paymentReview && order.status === "shipped" && (
                    <p className="actionmsg caption">
                      <Clock className="ico" />
                      You can request a return once your order arrives.
                    </p>
                  )}
                </div>
                <div className="endlink">
                  <Link className="link" href="/orders" prefetch={false}>
                    <ArrowLeft className="ico" />
                    Back to orders
                  </Link>
                </div>
              </aside>
            </div>
          </div>
        )}
        <OrderActionDialog
          action={action}
          order={order}
          eligible={
            action === "cancel"
              ? canCancel
              : action === "return"
                ? canReturn
                : false
          }
          pending={actionPending}
          checking={query.isFetching}
          statusUnavailable={query.isError}
          error={actionError}
          reviewRequired={reviewRequired}
          onClose={() => setAction(null)}
          onConfirm={confirmAction}
          onRefresh={refreshActionStatus}
          onRestoreFocus={() => {
            if (actionTrigger.current?.isConnected)
              actionTrigger.current.focus();
            else heading.current?.focus();
          }}
        />
      </div>
    </div>
  );
}
