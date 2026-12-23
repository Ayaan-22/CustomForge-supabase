import { AlertCircle, RefreshCw, ArrowRight, X } from "lucide-react";
import type { Order } from "@/lib/types";
import { OrderPhoto, amount, itemCount } from "./order-record";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type OrderAction = "cancel" | "return";

export function OrderActionDialog({
  action,
  order,
  eligible,
  pending,
  checking,
  statusUnavailable,
  error,
  reviewRequired,
  onClose,
  onConfirm,
  onRefresh,
  onRestoreFocus,
}: {
  action: OrderAction | null;
  order: Order;
  eligible: boolean;
  pending: boolean;
  checking: boolean;
  statusUnavailable: boolean;
  error: string | null;
  reviewRequired: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onRefresh: () => void;
  onRestoreFocus: () => void;
}) {
  const cancel = action === "cancel";
  return (
    <AlertDialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <AlertDialogContent
        className="forge-bag order-ui order-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}
        onEscapeKeyDown={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <AlertDialogHeader>
          <div className="row split">
            <div className="kicker">
              Order #{order.id.slice(0, 8).toUpperCase()}
            </div>
            <button
              type="button"
              className="close"
              aria-label="Close"
              disabled={pending}
              onClick={onClose}
            >
              <X size={21} />
            </button>
          </div>
          <AlertDialogTitle className="display">
            {cancel ? "Cancel order?" : "Request a return?"}
          </AlertDialogTitle>
          <AlertDialogDescription className="caption">
            {cancel
              ? "This cancels the entire order. You haven’t been charged, and you won’t need to pay on delivery. This can’t be undone."
              : "This request covers every item in the order. We’ll review it before issuing a refund."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="row split reviewline">
          <div className="row">
            <span className="mini-pics">
              {order.items.slice(0, 3).map((item, i) => (
                <OrderPhoto key={i} item={item} />
              ))}
            </span>
            {itemCount(order)}
          </div>
          <b>{amount(order.total)}</b>
        </div>
        {error && (
          <div className="tip alert" role="alert">
            <AlertCircle size={17} />
            <div>
              <strong>The request could not be confirmed.</strong>
              <p>{error}</p>
            </div>
          </div>
        )}
        {(reviewRequired || statusUnavailable) && (
          <div className="forge-order-action-review">
            <p>
              Refresh the order status before retrying. A connection failure can
              happen after a request reaches the server.
            </p>
            <button
              className="link"
              disabled={checking || pending}
              onClick={onRefresh}
            >
              <RefreshCw size={15} />
              {checking ? "Checking order…" : "Refresh order status"}
            </button>
          </div>
        )}
        {statusUnavailable && (
          <p className="forge-order-dialog-status" role="status">
            The current status could not be loaded. Confirm it before taking
            this action.
          </p>
        )}
        {!eligible && !checking && !statusUnavailable && (
          <p className="forge-order-dialog-status" role="status">
            The latest order status does not offer this action. Review your
            order details before continuing.
          </p>
        )}

        <AlertDialogFooter className="ctas">
          <AlertDialogAction
            className={cancel ? "primary danger" : "primary"}
            disabled={
              pending ||
              checking ||
              statusUnavailable ||
              reviewRequired ||
              !eligible
            }
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {pending ? (
              cancel ? (
                "Requesting cancellation…"
              ) : (
                "Submitting return request…"
              )
            ) : checking ? (
              "Checking order…"
            ) : cancel ? (
              "Yes, cancel order"
            ) : (
              <>
                Submit return request <ArrowRight className="ico" />
              </>
            )}
          </AlertDialogAction>
          <AlertDialogCancel className="secondary" disabled={pending}>
            {!eligible ? "Back to order" : cancel ? "Keep order" : "Go back"}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
