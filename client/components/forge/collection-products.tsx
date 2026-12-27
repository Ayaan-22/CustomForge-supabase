"use client";
import { ProductPlaceholder } from "./pending";
import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Heart,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";
import { ProductImage } from "./product-image";
import { announceCartAddition } from "./bag-items";
import { useCollection, type Listing } from "./collection-actions";
import { availableUnits, salePrice, displayMoney } from "@/lib/product-detail";
import { getProductHighlights } from "@/lib/product-highlights";
import { RequestError } from "@/lib/query-result";
import type { Product } from "@/lib/types";

type Props = { product: Product };
export function Thumbnail({ product: p }: Props) {
  return (
    <ProductImage
      src={p.images[0] || "/gaming-component.jpg"}
      width={80}
      height={64}
      alt=""
    />
  );
}
export function Favorite({
  product: p,
  inline = false,
}: Props & { inline?: boolean }) {
  const { saved, save, saving, loading } = useCollection();
  const on = saved.includes(p.id);
  return (
    <button
      className={(inline ? "heartline" : "favorite") + (on ? " on" : "")}
      aria-pressed={on}
      disabled={saving || loading}
      aria-label={
        on
          ? "Remove " + p.name + " from wishlist"
          : "Save " + p.name + " to wishlist"
      }
      onClick={() => save(p.id)}
    >
      <Heart className="ico" />
    </button>
  );
}
export function Buy({
  product: p,
  compact = false,
}: Props & { compact?: boolean }) {
  const { cart, show } = useCollection();
  const [adding, setAdding] = useState(false);
  const inBag = cart.items.some((item) => item.id === p.id);
  if (!availableUnits(p, []) || p.isActive === false)
    return (
      <Link
        className="outline tocart"
        aria-label={compact ? "View " + p.name : undefined}
        href={"/products/" + p.id}
      >
        {!compact && "View details"} <ArrowUpRight className="ico" />
      </Link>
    );
  async function buy() {
    if (adding) return;
    if (!inBag) {
      setAdding(true);
      try {
        await cart.addToCart(p);
      } catch {
        return;
      } finally {
        setAdding(false);
      }
    }
    show(undefined);
    announceCartAddition(inBag ? undefined : p.name);
  }
  return (
    <button
      className={(inBag ? "orange" : "black") + " tocart"}
      disabled={adding || cart.isPending(p.id) || cart.isLoading}
      onClick={buy}
      aria-label={inBag ? "View bag" : "Add " + p.name + " to bag"}
    >
      {inBag ? <Check className="ico" /> : <ShoppingBag className="ico" />}
      {compact ? null : adding ? "Adding…" : inBag ? "In bag" : "Add to bag"}
    </button>
  );
}
function Meta({ product: p }: Props) {
  return (
    <div className="row split byline">
      <span className="caps">{p.brand}</span>
      {p.ratings?.totalReviews > 0 ? (
        <span className="rating">
          <Star className="ico" />
          {p.ratings.average.toFixed(1)}
        </span>
      ) : (
        <span>No reviews</span>
      )}
    </div>
  );
}
function Price({ product }: Props) {
  const amount = salePrice(product);
  return (
    <div className="cash">
      {displayMoney(amount)}
      {amount < product.originalPrice && (
        <s>{displayMoney(product.originalPrice)}</s>
      )}
    </div>
  );
}
type Variant = "full" | "matrix" | "brief" | "quick";
export function RemoveComparison({ product }: Props) {
  const { compare } = useCollection();
  return (
    <button
      className="dismiss"
      onClick={() => compare(product)}
      aria-label={"Remove " + product.name + " from comparison"}
    >
      <X className="ico" />
    </button>
  );
}
function Media({ product: p, variant }: Props & { variant: Variant }) {
  const { show, comparison, compare } = useCollection();
  const [hover, setHover] = useState(false);
  const [loaded, setLoaded] = useState("");
  const alternate = p.images.find((src) => src && src !== p.images[0]);
  const active = comparison.some((item) => item.id === p.id);
  const sale = Math.round((1 - salePrice(p) / p.originalPrice) * 100);
  const sizes = "(max-width:705px) 46vw, (max-width:1600px) 31vw, 520px";
  const img = (
    <ProductImage
      src={p.images[0] || "/gaming-component.jpg"}
      fill
      sizes={sizes}
      alt={p.name}
    />
  );
  return (
    <div className="media">
      {variant === "quick" ? (
        img
      ) : (
        <button
          className="photo"
          aria-label={"Quick view " + p.name}
          onClick={() => show({ kind: "quick", product: p })}
          onPointerEnter={(e) => setHover(e.pointerType !== "touch")}
          onPointerLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
        >
          {img}
          {alternate && (hover || loaded === alternate) && (
            <ProductImage
              src={alternate}
              fill
              sizes={sizes}
              className={
                "alt" + (hover && loaded === alternate ? " visible" : "")
              }
              alt=""
              onLoad={() => setLoaded(alternate)}
              onError={() => setLoaded("")}
            />
          )}
        </button>
      )}
      {!availableUnits(p, []) || p.isActive === false ? (
        <span className="tag sold">Out of stock</span>
      ) : sale > 0 && variant !== "brief" ? (
        <span className="tag">−{sale}%</span>
      ) : null}
      {variant === "matrix" ? (
        <RemoveComparison product={p} />
      ) : (
        <Favorite product={p} />
      )}
      {variant === "full" && (
        <button
          className="mark"
          aria-pressed={active}
          aria-label={"Compare " + p.name}
          onClick={() => compare(p)}
        >
          <i>{active && <Check className="ico" />}</i>Compare
        </button>
      )}
    </div>
  );
}
export function CollectionProduct({
  product: p,
  variant = "full",
}: Props & { variant?: Variant }) {
  const { compare, comparison } = useCollection();
  const Heading = variant === "matrix" || variant === "full" ? "h2" : "h3";
  const brief = variant === "brief";
  const quick = variant === "quick";
  const highlights = getProductHighlights(p);
  const href = "/products/" + p.id;
  const demo = p.sku?.startsWith("CF-DEMO-") || /\(demo\)/i.test(p.name);
  return (
    <article className={variant === "matrix" ? "specs" : "piece"}>
      <Media product={p} variant={variant} />
      {!brief && <Meta product={p} />}
      <Heading>
        <Link href={href} prefetch={false}>
          {p.name}
        </Link>
      </Heading>
      {demo && <span className="quiet">Demo product</span>}
      {brief ? (
        <Price product={p} />
      ) : variant === "matrix" ? (
        <>
          <Price product={p} />
          <div className="row">
            <Buy product={p} />
            <Favorite product={p} inline />
          </div>
        </>
      ) : (
        <>
          {quick ? (
            <>
              <p>{p.description}</p>
              {highlights.map((h) => (
                <div key={h.label}>
                  <b>{h.label}</b> {h.value}
                </div>
              ))}
              <p>
                {p.availability} · {p.category}
              </p>
            </>
          ) : (
            <p className="sub">
              {highlights.map((h) => h.value).join(" · ") || p.category}
            </p>
          )}
          <div className="row split buy">
            <Price product={p} />
            <Buy product={p} />
          </div>
          {quick && (
            <>
              <button className="outline wide" onClick={() => compare(p)}>
                {comparison.some((item) => item.id === p.id)
                  ? "Remove from comparison"
                  : "Add to comparison"}
              </button>
              <Link className="under wide" href={href}>
                View full details <ArrowUpRight className="ico" />
              </Link>
            </>
          )}
        </>
      )}
    </article>
  );
}
export function ListingFallback({
  entry,
  snapshot,
}: {
  entry: Listing;
  snapshot?: Product;
}) {
  const { query, id } = entry;
  const { save, saving } = useCollection();
  const gone =
    query.error instanceof RequestError && query.error.status === 404;
  return (
    <div className="missing">
      {snapshot && <RemoveComparison product={snapshot} />}
      {query.isPaused ? (
        <span>Product details will load when you reconnect.</span>
      ) : query.isPending ? (
        <>
          <ProductPlaceholder />
          <strong>{snapshot?.name}</strong>
          <span role="status">Loading current details…</span>
        </>
      ) : (
        <>
          <AlertTriangle />
          <strong>{snapshot?.name}</strong>
          <span>
            {gone ? "Listing unavailable" : "Details couldn’t refresh"}
          </span>
          <button
            className="under"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            {query.isFetching ? "Refreshing…" : "Try again"}
          </button>
          {!snapshot && (
            <button
              className="under"
              disabled={saving}
              onClick={() => save(id)}
            >
              Remove saved item
            </button>
          )}
        </>
      )}
    </div>
  );
}
