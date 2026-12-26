"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { Order } from "@/lib/types";
import {
  paymentPresentation,
  stripeCheckoutUrl,
} from "@/lib/payment-presentation";
import { requireSuccess } from "@/lib/query-result";
import { PaymentService } from "@/services/payment-service";

export function useStripeHandoff(order: Order, enabled: boolean) {
  const started = useRef<number | null>(null);
  const [opening, setOpening] = useState(false);
  const [navigationError, setNavigationError] = useState(false);
  const session = useMutation({
    retry: false,
    mutationFn: async () => {
      const result = requireSuccess(
        await PaymentService.createStripeSession({ orderId: order.id }),
      );
      return stripeCheckoutUrl(result.data?.url);
    },
    onError: () => {
      started.current = null;
      setOpening(false);
    },
  });

  function start() {
    if (
      !enabled ||
      started.current !== null ||
      session.isPending ||
      paymentPresentation(order) !== "ready"
    )
      return;
    started.current = Date.now();
    setNavigationError(false);
    setOpening(true);
    session.mutate();
  }

  // Staying on the store cancels navigation only. The API owns session reuse.
  function stay() {
    started.current = null;
    setOpening(false);
  }

  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) stay();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  useEffect(() => {
    if (!opening) return;
    if (!enabled) {
      stay();
      return;
    }
    if (!session.data || started.current === null) return;
    const checkout = session.data;
    const timer = window.setTimeout(
      () => {
        if (started.current === null || paymentPresentation(order) !== "ready")
          return;
        try {
          window.location.assign(checkout);
        } catch {
          setNavigationError(true);
          stay();
        }
      },
      Math.max(0, 1500 - (Date.now() - started.current)),
    );
    return () => window.clearTimeout(timer);
  }, [enabled, opening, order, session.data]);

  return {
    start,
    stay,
    opening,
    pending: session.isPending,
    error: navigationError
      ? "The browser couldn’t open checkout. Please try again."
      : session.error?.message,
  };
}
