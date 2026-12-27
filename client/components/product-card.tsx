"use client";
import "@/app/forge-cards.css";
import { useState } from "react";
import Link from "next/link";
import { ProductImage as Image } from "@/components/forge/product-image";
import {
  AlertCircle,
  ShoppingBag,
  Star,
  Check,
  PackageSearch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, finalPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { availableUnits } from "@/lib/product-detail";
import { useCart } from "@/hooks/use-cart";
import { WishlistButton } from "@/components/wishlist-button";
import { CompareButton } from "@/components/forge/compare-button";
import { QuickView } from "@/components/forge/quick-view";
import { announceCartAddition } from "@/components/forge/mini-cart";
import { cn } from "@/lib/utils";
import { getProductHighlights } from "@/lib/product-highlights";

export function ProductCard({
  product,
  className,
  compact = false,
  catalog = false,
  updating = false,
  sizes,
}: {
  product: Product;
  className?: string;
  compact?: boolean;
  catalog?: boolean;
  updating?: boolean;
  sizes?: string;
}) {
  const { addToCart, isPending, items, isLoading } = useCart();
  const [added, setAdded] = useState(false);
  const [requestedAlternate, setRequestedAlternate] = useState<string>();
  const [loadedAlternate, setLoadedAlternate] = useState<string>();
  const [failedAlternate, setFailedAlternate] = useState<string>();
  const [imageHovered, setImageHovered] = useState(false);
  const [imageFocused, setImageFocused] = useState(false);
  const discount = product.discountPercentage || 0;
  const price =
    product.finalPrice ?? finalPrice(product.originalPrice, discount);
  const unavailable = !availableUnits(product, []);
  const full = !unavailable && !availableUnits(product, items);
  const pending = isPending(product.id);
  const href = `/products/${product.id}`;
  const primaryImage = product.images[0] || "/gaming-component.jpg";
  const alternateImage = product.images.find(
    (source, index) => index > 0 && source && source !== primaryImage,
  );
  const highlights = getProductHighlights(product);
  const specifications = highlights.length > 0 && (
    <dl className="forge-card-highlights" aria-label="Key specifications">
      {highlights.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd title={value}>{value}</dd>
        </div>
      ))}
    </dl>
  );
  const isDemo =
    product.sku.startsWith("CF-DEMO-") || /\(demo\)/i.test(product.name);
  const showAlternate =
    alternateImage &&
    loadedAlternate === alternateImage &&
    failedAlternate !== alternateImage &&
    (imageHovered || imageFocused);
  // Use the same responsive source for both views. Alternates are mounted only
  // after deliberate pointer/focus intent, keeping untouched grids lightweight.
  const imageSizes = sizes ?? (compact
    ? "(max-width: 1040px) 46vw, (max-width: 1680px) 30vw, 510px"
    : "(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 45vw, (max-width: 1279px) 33vw, 330px");
  const addButton = (
    <Button
      className={catalog ? "orange purchase" : "forge-add"}
      disabled={updating || unavailable || pending || isLoading}
      onClick={async () => {
        if (full) return announceCartAddition();
        try {
          await addToCart(product);
          setAdded(true);
          announceCartAddition();
        } catch {
          return;
        }
      }}
      aria-label={`${unavailable ? "Out of stock" : pending ? "Adding…" : full ? "View bag" : added ? "Add another" : "Add to cart"}: ${product.name}`}
    >
      {added ? <Check size={15} /> : <ShoppingBag size={15} />}
      {pending ? (
        <span className="forge-processing">
          <i />
          {!compact && !catalog && "Adding…"}
        </span>
      ) : full ? (
        (catalog || !compact) && <span>View bag</span>
      ) : catalog ? (
        <span>{unavailable ? "Sold out" : added ? "Added" : "Add to bag"}</span>
      ) : compact ? null : unavailable ? (
        "Out of stock"
      ) : added ? (
        "Add another"
      ) : (
        "Add to cart"
      )}
    </Button>
  );
  const displayPrice = (amount: number) =>
    catalog ? formatPrice(amount).replace(/\.00$/, "") : formatPrice(amount);
  const wishlist = (
    <WishlistButton
      productId={product.id}
      variant="icon"
      className={catalog ? "save" : "forge-card-wishlist"}
    />
  );
  return (
    <article
      className={cn(
        catalog ? "product" : "forge-product-card forge-decision-card group",
        className,
      )}
    >
      <div
        className={catalog ? "photo" : "forge-product-image"}
        onPointerEnter={(event) => {
          if (event.pointerType === "touch") return;
          setImageHovered(true);
          if (alternateImage) setRequestedAlternate(alternateImage);
        }}
        onPointerLeave={() => setImageHovered(false)}
        onFocus={() => {
          setImageFocused(true);
          if (alternateImage) setRequestedAlternate(alternateImage);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setImageFocused(false);
          }
        }}
      >
        <Link
          href={href}
          prefetch={imageHovered || imageFocused ? null : false}
          className={
            catalog ? "open" : "forge-card-image-link absolute inset-0"
          }
        >
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            sizes={imageSizes}
            className={cn("forge-card-photo", showAlternate && "is-obscured")}
          />
          {alternateImage && requestedAlternate === alternateImage && (
            <Image
              src={alternateImage}
              alt=""
              aria-hidden="true"
              fill
              sizes={imageSizes}
              loading="eager"
              onLoad={() => setLoadedAlternate(alternateImage)}
              onError={() => setFailedAlternate(alternateImage)}
              className={cn(
                "forge-card-photo forge-image-secondary",
                showAlternate && "is-visible",
              )}
            />
          )}
        </Link>
        <QuickView
          catalog={catalog}
          product={product}
          sold={unavailable}
          full={full}
          pending={pending}
          updating={updating || isLoading}
          onAdd={() => addToCart(product)}
        >
          {(catalog || compact) && specifications}
        </QuickView>
        {catalog && (
          <>
            {wishlist}
            {unavailable ? (
              <span className="sale sold">Sold out</span>
            ) : discount > 0 ? (
              <span className="sale">−{discount}%</span>
            ) : null}
          </>
        )}
        {isDemo && <span className="forge-card-media-note">Demo listing</span>}
      </div>
      {catalog ? (
        <div className="info">
          <div className="sub row split">
            <span>{product.brand}</span>
            {product.ratings.totalReviews > 0 ? (
              <span
                className="rating row"
                aria-label={`${product.ratings.average.toFixed(1)} stars from ${product.ratings.totalReviews} reviews`}
              >
                <Star size={14} fill="currentColor" />
                {product.ratings.average.toFixed(1)}
              </span>
            ) : (
              <span>No reviews yet</span>
            )}
          </div>
          <h3>
            <Link href={href} prefetch={false}>{product.name}</Link>
          </h3>
          <p className="specs">
            {highlights.map((h) => h.value).join(" · ") || product.category}
          </p>
          <div className="row split buy">
            <span className="price">
              {displayPrice(price)}
              {discount > 0 && <del>{displayPrice(product.originalPrice)}</del>}
            </span>
            {addButton}
          </div>
          <div className="row split minor">
            <span className={cn("avail", unavailable && "out")}>
              {product.availability}
            </span>
            <CompareButton product={product} catalog />
          </div>
        </div>
      ) : (
        <>
          {discount > 0 ? (
            <span className="forge-product-badge">SAVE {discount}%</span>
          ) : product.isFeatured ? (
            <span className="forge-product-badge is-featured">FORGE PICK</span>
          ) : null}
          {wishlist}
          <div className="forge-card-body">
            {!compact && (
              <div className="forge-card-meta">
                <span>{product.brand}</span>
                <span>{product.category}</span>
              </div>
            )}
            <Link href={href} prefetch={false} className="forge-card-title line-clamp-2">
              {product.name}
            </Link>
            {!compact && specifications}
            <div className="forge-card-rating">
              <Star size={12} />
              {product.ratings.totalReviews > 0 ? (
                <>
                  <strong>{product.ratings.average.toFixed(1)}</strong>
                  <span>({product.ratings.totalReviews} reviews)</span>
                </>
              ) : (
                <span>No reviews yet</span>
              )}
            </div>
            <div className="mt-auto">
              <div className="forge-card-pricing">
                <strong>{formatPrice(price)}</strong>
                {discount > 0 && (
                  <del>{formatPrice(product.originalPrice)}</del>
                )}
              </div>
              <p
                className={cn(
                  "forge-card-stock",
                  unavailable && "is-unavailable",
                )}
              >
                <i />
                {product.availability}
              </p>
            </div>
          </div>
          <div className="forge-card-actions">
            {addButton}
            <CompareButton product={product} />
          </div>
        </>
      )}
    </article>
  );
}

export { ProductCardSkeleton } from "./forge/shelf-skeleton";
export function ProductCardError({
  message = "We couldn't load the catalog. Please try again.",
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "forge-empty rounded-lg border border-destructive/30 bg-card p-6",
        className,
      )}
      role="alert"
    >
      <AlertCircle size={32} />
      <h2>Connection interrupted.</h2>
      <p>{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Reconnect to the catalog
        </Button>
      )}
    </div>
  );
}
export function ProductCardEmpty({
  title = "No gear in this loadout.",
  description = "Try a different category or adjust your filters.",
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "forge-empty rounded-lg border border-dashed bg-card p-6",
        className,
      )}
    >
      <PackageSearch size={36} />
      <h2>{title}</h2>
      <p>{description}</p>
      <Button asChild variant="outline">
        <Link href="/products">Explore all gear</Link>
      </Button>
    </div>
  );
}
