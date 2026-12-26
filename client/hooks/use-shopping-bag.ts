"use client";

import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { useAuth } from "@/lib/auth-context";
import { hasCheckoutTotals } from "@/lib/checkout-summary";
import { cartLine } from "@/lib/cart-presentation";
import type { CartStoreItem } from "@/lib/cart-store";
import { useCart } from "./use-cart";

type Change = {
  owner: string | undefined;
  message: string;
  removed: CartStoreItem[];
  coupon?: string;
};

// Both the page and the drawer can display the last edit. Never persist an
// account's removed products, or roll back unrelated edits made after it.
const useHistory = create<{ change?: Change; restoring: boolean }>(() => ({
  restoring: false,
}));
let expiry: ReturnType<typeof setTimeout>;
function remember(change?: Change) {
  clearTimeout(expiry);
  useHistory.setState({ change });
  if (change)
    expiry = setTimeout(() => useHistory.setState({ change: undefined }), 8000);
}

export function useShoppingBag() {
  const cart = useCart();
  const { user, isAuthenticated, isEmailVerified } = useAuth();
  const owner = user?.id;
  const { change, restoring } = useHistory();
  const [failure, setFailure] = useState("");
  const current = useRef(owner);
  useEffect(() => {
    current.current = owner;
    setFailure("");
    if (useHistory.getState().change?.owner !== owner) remember();
  }, [owner]);
  const confirmed = hasCheckoutTotals(cart.totals) ? cart.totals : undefined;
  const waiting = isAuthenticated && isEmailVerified && !confirmed;
  const lines = cart.items.map((item) => cartLine(item, confirmed));
  const warnings = [
    ...new Set(
      [
        cart.totals?.couponError,
        ...(cart.totals?.warnings ?? []).map((w) => w.message),
      ].filter((value): value is string => !!value),
    ),
  ];
  const busy = cart.isPending() || restoring;
  // A stock warning belongs on its own line, without a second summary alert.
  const blocked = busy || !!cart.error || cart.isRefreshing || !!warnings.length ||
    lines.some((line) => line.status.blockingMessage) || waiting;
  const savings = lines.reduce((sum, line) => sum + line.savings, 0);
  const notice = change?.owner === owner ? change : undefined;

  async function remove(id?: string) {
    if (busy) return;
    const removed = id ? cart.items.filter((i) => i.id === id) : cart.items;
    if (!removed.length) return;
    setFailure("");
    try {
      if (id) await cart.removeAsync(id);
      else await cart.clearAsync();
      if (current.current === owner)
        remember({
          owner,
          removed,
          message: id ? removed[0].product.name + " removed." : "Bag cleared.",
          coupon: id ? undefined : confirmed?.coupon?.code,
        });
    } catch {
      setFailure(
        id
          ? "Couldn’t remove this item. Try again."
          : "Couldn’t clear your bag. Try again.",
      );
    }
  }
  async function undo() {
    if (
      !notice ||
      busy ||
      cart.isRefreshing ||
      cart.error ||
      useHistory.getState().restoring
    )
      return;
    useHistory.setState({ restoring: true });
    remember();
    setFailure("");
    const pending = notice.removed.filter(
      (item) => !cart.items.some((i) => i.id === item.id),
    );
    try {
      while (pending.length) {
        if (current.current !== owner) return;
        const item = pending[0];
        await cart.addToCart(item.product, item.quantity, true);
        pending.shift();
      }
      if (notice.coupon && !confirmed?.coupon && owner === current.current)
        await cart.setCoupon(notice.coupon, true);
    } catch {
      if (current.current === owner) {
        if (pending.length)
          remember({
            ...notice,
            removed: pending,
            message:
              "Some items couldn’t be restored. Check availability and try again.",
          });
        else setFailure("Items restored. Recheck your promo code at checkout.");
      }
    } finally {
      useHistory.setState({ restoring: false });
    }
  }
  return {
    ...cart,
    lines,
    busy,
    blocked,
    confirmed,
    waiting,
    savings,
    warnings,
    notice,
    failure,
    remove,
    undo,
    total: confirmed?.total ?? cart.subtotal,
    totalLabel: confirmed ? "Order total" : "Subtotal",
  };
}
export type ShoppingBagState = ReturnType<typeof useShoppingBag>;
