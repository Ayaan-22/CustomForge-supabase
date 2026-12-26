"use client";

import { PendingRows } from "./pending";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { ShoppingBagState } from "@/hooks/use-shopping-bag";
import { useIsInWishlist, useToggleWishlist } from "@/hooks/use-wishlist";
import { displayMoney, availableUnits, salePrice } from "@/lib/product-detail";
import type { Product } from "@/lib/types";
import { ProductImage } from "./product-image";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

export function announceCartAddition(name?: string) {
  window.dispatchEvent(new CustomEvent("forge-cart-added", { detail: name }));
}

type Props = { bag: ShoppingBagState; close?: () => void };
export function SaveItem({
  product,
  label = false,
}: {
  product: Product;
  label?: boolean;
}) {
  const saved = useIsInWishlist(product.id);
  const { toggle, isLoading } = useToggleWishlist();
  return (
    <button
      className="heart"
      disabled={isLoading}
      aria-pressed={saved}
      aria-label={(saved ? "Unsave " : "Save ") + product.name}
      onClick={async () => {
        try {
          await toggle(product.id, saved);
        } catch {
          toast.error("Couldn’t update your wishlist. Please try again.");
        }
      }}
    >
      <Heart className="ico" />
      {label && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
export function AddItem({
  bag,
  product,
  onAdded,
}: {
  bag: ShoppingBagState;
  product: Product;
  onAdded?: () => void;
}) {
  const [adding, setAdding] = useState(false);
  return (
    <button
      className={onAdded ? "orange" : "quick"}
      disabled={
        adding || bag.busy || !!bag.error || !availableUnits(product, bag.items)
      }
      aria-label={"Add " + product.name + " to bag"}
      onClick={async () => {
        setAdding(true);
        try {
          await bag.addToCart(product);
          onAdded?.();
          announceCartAddition(product.name);
        } catch {
          /* The shared mutation reports cart errors. */
        } finally {
          setAdding(false);
        }
      }}
    >
      {onAdded ? (
        <>
          {adding ? "Adding…" : "Add to bag"}
          <ShoppingBag className="ico" />
        </>
      ) : (
        <>
          <Plus className="ico" />
          <span>Add</span>
        </>
      )}
    </button>
  );
}
function details(p: Product) {
  const specs = p.specifications
    ?.map((s) => s.value)
    .filter((s) => s && String(s).length <= 28)
    .slice(0, 2);
  return specs?.length ? specs.join(" · ") : p.category;
}

export function BagPhoto({
  bag,
  product: p,
  close,
  sizes,
}: { product: Product; sizes: string } & Props) {
  const [open, setOpen] = useState(false);
  const room = availableUnits(p, bag.items);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="artbox" aria-label={"Quick look at " + p.name}>
          <ProductImage
            src={p.images[0] || "/gaming-component.jpg"}
            fill
            sizes={sizes}
            alt={p.name}
          />
        </button>
      </SheetTrigger>
      <SheetContent className="forge-bag bag-sheet">
        <div className="drawtop">
          <SheetTitle className="display">Quick look</SheetTitle>
        </div>
        <div className="drawbody">
          <div className="feature">
            <ProductImage
              src={p.images[0] || "/gaming-component.jpg"}
              fill
              sizes="370px"
              alt={p.name}
            />
          </div>
          <div className="meta">{p.brand}</div>
          <h3 className="itemname">{p.name}</h3>
          <SheetDescription className="spec">{details(p)}</SheetDescription>
          <div className="row split subtotal">
            <strong>{displayMoney(salePrice(p))}</strong>
            <SaveItem product={p} label />
          </div>
          <div className="stack">
            {room > 0 && p.isActive !== false ? (
              <AddItem product={p} bag={bag} onAdded={() => setOpen(false)} />
            ) : (
              <p role="status">No more units available.</p>
            )}
            <Link
              className="outline"
              href={"/products/" + p.id}
              onClick={() => {
                setOpen(false);
                close?.();
              }}
            >
              View product <ArrowRight className="ico" />
            </Link>
            <button className="under" onClick={() => setOpen(false)}>
              Back
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function BagItem({
  bag,
  line,
  close,
}: { line: ShoppingBagState["lines"][number] } & Props) {
  const { product: p, id, quantity, status, amount, original, unit } = line;
  const photo = (
    <BagPhoto
      product={p}
      bag={bag}
      close={close}
      sizes={close ? "90px" : "(max-width: 800px) 124px, 200px"}
    />
  );
  const title = (
    <Link
      prefetch={false}
      className="itemname"
      href={"/products/" + id}
      onClick={close}
    >
      {p.name}
    </Link>
  );
  const stock = (
    <div
      className={
        "availability" +
        (status.blockingMessage || (p.stock ?? Infinity) <= 2 ? " low" : "")
      }
    >
      {status.label}
    </div>
  );
  const remove = (
    <button
      className="remove"
      aria-label={"Remove " + p.name + " from cart"}
      disabled={bag.busy}
      onClick={() => bag.remove(id)}
    >
      <Trash2 className="ico" />
      {!close && <span>Remove</span>}
    </button>
  );
  const stepper = (
    <div className="stepper">
      <button
        aria-label={"Decrease quantity for " + p.name}
        disabled={bag.busy || quantity <= 1 || !availableUnits(p, [])}
        onClick={() => bag.updateQty(id, Math.min(quantity - 1, availableUnits(p, [])))}
      >
        <Minus className="ico" />
      </button>
      <output
        key={quantity}
        className="flash"
        aria-label={"Quantity for " + p.name}
      >
        {quantity}
      </output>
      <button
        aria-label={"Increase quantity for " + p.name}
        disabled={bag.busy || !status.canIncrease}
        onClick={() => bag.updateQty(id, quantity + 1)}
      >
        <Plus className="ico" />
      </button>
    </div>
  );
  const was = line.savings > 0 ? <del>{displayMoney(original)}</del> : null;
  const cost = (
    <div className="cost">
      {close && was}
      <b>{displayMoney(amount)}</b>
      {!close && (
        <>
          {was}
          {quantity > 1 && <small>{displayMoney(unit)} each</small>}
        </>
      )}
    </div>
  );
  const issue = status.blockingMessage && (
    <p className="line-warning" role="alert">
      {status.blockingMessage}
    </p>
  );
  if (close)
    return (
      <article className="minirow">
        {photo}
        <div>
          <div className="row split">
            {title}
            {remove}
          </div>
          {stock}
          <div className="row split tools">
            {stepper}
            {cost}
          </div>
          {issue}
        </div>
      </article>
    );
  return (
    <article className="line">
      <div className="detail">
        {photo}
        <div>
          <div className="copy">
            <div className="meta">{p.brand}</div>
            {title}
            <p className="spec">{details(p)}</p>
            {stock}
          </div>
          <div className="smalltools">
            <SaveItem product={p} label />
            {remove}
          </div>
        </div>
      </div>
      {stepper}
      {cost}
      {issue}
    </article>
  );
}
export function BagFeedback({ bag }: { bag: ShoppingBagState }) {
  return (
    <>
      {bag.notice && (
        <div className="notice row split" role="status">
          <span>{bag.notice.message}</span>
          <button
            className="under"
            disabled={bag.busy || bag.isRefreshing || !!bag.error}
            onClick={bag.undo}
          >
            Undo
          </button>
        </div>
      )}
      {bag.failure && (
        <p className="notice" role="alert">
          {bag.failure}
        </p>
      )}
    </>
  );
}

export function BagStatus({ bag, close }: Props) {
  if (bag.offline)
    return (
      <p role="alert" className="notice">
        You’re offline. Your bag will refresh when you reconnect.
      </p>
    );
  if (bag.isLoading) return <PendingRows label="Loading your cart…" />;
  if (bag.error)
    return (
      <div className="empty" role="alert">
        <RefreshCw className="ico" />
        <h2 className="display">Let’s get your gear back.</h2>
        <p>{bag.error.message}</p>
        <button className="orange" onClick={() => bag.retry()}>
          Retry cart
        </button>
      </div>
    );
  return (
    <div className="empty">
      <ShoppingBag className="ico" />
      <h2 className="display">Your bag is empty.</h2>
      <p>Pick up a new part or start a build from scratch.</p>
      <div className="row">
        <Link className="orange" href="/products" onClick={close}>
          Shop all <ArrowRight className="ico" />
        </Link>
        <Link className="outline" href="/pc-builder" onClick={close}>
          PC builder
        </Link>
      </div>
    </div>
  );
}

export function BagIssues({ bag }: { bag: ShoppingBagState }) {
  return (
    <>
      {(bag.warnings.length > 0 || bag.waiting) && (
        <div className="notice" role="alert">
          {bag.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
          {bag.waiting && (
            <p>Waiting for shipping, tax and your full order total.</p>
          )}
          {bag.totals?.couponError && (
            <button
              className="under"
              onClick={() => bag.setCoupon().catch(() => {})}
              disabled={bag.busy}
            >
              Remove promo code
            </button>
          )}
          {(bag.waiting || bag.totals) && (
            <button
              className="under"
              onClick={() => bag.retry()}
              disabled={bag.isRefreshing || bag.busy}
            >
              Refresh cart
            </button>
          )}
        </div>
      )}
      {bag.isRefreshing && (
        <p role="status">Refreshing prices and availability…</p>
      )}
    </>
  );
}
export function BagTotal({ bag }: { bag: ShoppingBagState }) {
  return (
    <div className="row split subtotal" aria-live="polite">
      <span>{bag.totalLabel}</span>
      <strong key={bag.total} className="flash">
        {displayMoney(bag.total)}
      </strong>
    </div>
  );
}
export function CheckoutAction({ bag, close }: Props) {
  return bag.blocked ? (
    <button className="orange" disabled>
      {bag.busy || bag.isRefreshing ? "Updating cart…" : "Review your cart"}
    </button>
  ) : (
    <Link className="orange" href="/checkout" prefetch={false} onClick={close}>
      Checkout <ArrowRight className="ico" />
    </Link>
  );
}
