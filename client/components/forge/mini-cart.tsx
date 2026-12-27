"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useShoppingBag } from "@/hooks/use-shopping-bag";
import { displayMoney } from "@/lib/product-detail";
import {
  BagFeedback,
  BagItem,
  BagTotal,
  BagIssues,
  BagStatus,
  CheckoutAction,
} from "./bag-items";
import dynamic from "next/dynamic";
import "@/app/forge-bag.css";
export { announceCartAddition } from "./bag-items";

// Recommendations and their compatibility rules are only needed in an open bag.
const BagSuggestions = dynamic(
  () => import("./bag-suggestions").then((mod) => mod.BagSuggestions),
  { ssr: false },
);

export function MiniCart() {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("");
  const bag = useShoppingBag();
  const body = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useEffect(() => {
    const show = (event: Event) => {
      setAdded((event as CustomEvent<string>).detail || "");
      setOpen(true);
      body.current?.scrollTo({ top: 0 });
    };
    window.addEventListener("forge-cart-added", show);
    return () => window.removeEventListener("forge-cart-added", show);
  }, []);
  useEffect(() => {
    if (!open) {
      setAdded("");
      return;
    }
    if (!added) return;
    const timer = setTimeout(() => setAdded(""), 3500);
    return () => clearTimeout(timer);
  }, [open, added]);
  const ready = !bag.isLoading && !bag.error && !!bag.items.length;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          className="forge-nav-icon forge-cart-trigger"
          aria-label={`Open cart, ${bag.count} items`}
        >
          <ShoppingBag size={20} />
          {bag.count > 0 && (
            <span key={bag.count} className="forge-cart-count">
              {bag.count}
            </span>
          )}
          <span className="hidden xl:inline">Cart</span>
        </button>
      </SheetTrigger>
      <SheetContent className="forge-bag bag-sheet forge-mini-cart">
        <div className="drawtop row">
          <SheetTitle className="display">Your bag</SheetTitle>
          <b>({bag.count})</b>
          <SheetDescription className="sr-only">
            Review your gear before checkout.
          </SheetDescription>
        </div>
        <div className="drawbody" ref={body}>
          {added && !bag.notice && (
            <div className="notice" role="status">
              {added} added.
            </div>
          )}
          <BagFeedback bag={bag} />
          {ready ? (
            <>
              {bag.lines.map((line) => (
                <BagItem key={line.id} bag={bag} line={line} close={close} />
              ))}
              <BagTotal bag={bag} />
              <p className="hint">
                {bag.savings > 0 && <b>Saving {displayMoney(bag.savings)}. </b>}
                {bag.confirmed
                  ? "Includes shipping, tax and applied discounts."
                  : "Shipping and tax at checkout."}
              </p>
              <BagIssues bag={bag} />
              <div className="stack">
                <CheckoutAction bag={bag} close={close} />
                <Link
                  className="outline"
                  href="/cart"
                  prefetch={false}
                  onClick={close}
                >
                  View full bag
                </Link>
              </div>
              <BagSuggestions bag={bag} close={close} />
            </>
          ) : (
            <BagStatus bag={bag} close={close} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
