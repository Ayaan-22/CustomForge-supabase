"use client";
import { useEffect, useState } from "react";
import { rememberView } from "@/lib/recent-products";
import { measureActionBar } from "@/lib/mobile-bars";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Check,
  ShoppingBag,
  LoaderCircle,
  ShieldCheck,
  Package,
  Ruler,
  Minus,
  Plus,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import {
  availableUnits,
  displayMoney,
  salePrice,
  MAX_UNITS_PER_PRODUCT,
} from "@/lib/product-detail";
import type { Product } from "@/lib/types";
import { useForgeStore } from "@/lib/forge-store";
import { getProductProfile } from "@/lib/product-depth";
import { useCart } from "@/hooks/use-cart";
import { WishlistButton } from "../wishlist-button";
import { ProductCard } from "../product-card";
import { ReviewList, Stars } from "../review-list";
import { ProductPlaceholder } from "./pending";
import { ProductMedia } from "./product-media";
import { ProductSections } from "./product-sections";
import { announceCartAddition } from "./mini-cart";
import { CompareButton } from "./compare-button";
import { categoryEntry, categoryHref } from "./navigation-categories";
import {
  ProductStory,
  ProductTechnicalDetails,
  listedWarranty,
} from "./product-story";
import { ProductComplements } from "./product-complements";
import { ProductFAQ } from "./product-faq";
import { Reveal } from "./experience";
import { useNearViewport } from "@/hooks/use-near-viewport";

function BuyBox({ product }: { product: Product }) {
  const { items, addToCart, isPending, isLoading } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [failure, setFailure] = useState(false);
  const remaining = availableUnits(product, items);
  const amount = Math.max(1, Math.min(remaining, quantity));
  const price = salePrice(product);
  const demo =
    product.sku.startsWith("CF-DEMO-") || /\(demo\)/i.test(product.name);
  const sold = product.isActive === false ||
    product.availability === "Out of Stock" ||
    (product.availability === "In Stock" && product.stock === 0);
  const pending = isPending(product.id);
  const disabled = !remaining || pending || isLoading;
  const label = sold
    ? "Sold out"
    : !remaining
      ? product.stock === 0
        ? "Unavailable"
        : (product.stock ?? Infinity) > MAX_UNITS_PER_PRODUCT
          ? "Bag limit reached"
          : "All in bag"
      : pending
        ? "Updating bag…"
        : added
          ? "Add another"
          : amount > 1
            ? "Add " + amount + " to bag"
            : "Add to bag";
  const comparison = useForgeStore((s) => s.comparison);
  const count = product.ratings.totalReviews;
  const name = product.name.trim();
  const tail = name.lastIndexOf(" ") + 1;
  function adjust(delta: number) {
    setQuantity(amount + delta);
    setAdded(false);
  }
  async function add() {
    if (disabled) return;
    setFailure(false);
    try {
      await addToCart(product, amount);
      setAdded(true);
      setQuantity(1);
      announceCartAddition();
    } catch {
      setFailure(true);
    }
  }
  const button = (
    <button className="orange" disabled={disabled} onClick={add}>
      {pending ? (
        <LoaderCircle className="animate-spin" />
      ) : added ? (
        <Check />
      ) : (
        <ShoppingBag />
      )}
      <span aria-live="polite">
        {failure && !disabled ? "Try again" : label}
      </span>
    </button>
  );
  return (
    <div className="purchase">
      <div className="caps eyebrow">
        {product.brand} / {categoryEntry(product.category).label}
      </div>
      <h1 className="display">
        {name.slice(0, tail)}
        <span className="title-tail">
          {name.slice(tail)}
          <svg className="swash" viewBox="0 0 300 24" aria-hidden>
            <path
              fill="currentColor"
              d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
            />
          </svg>
        </span>
      </h1>
      <a href="#reviews" className="rating row">
        <Stars value={count ? product.ratings.average : 0} />
        {count > 0 && <b>{product.ratings.average.toFixed(1)}</b>}
        <span className="under">
          {count
            ? count + (count === 1 ? " review" : " reviews")
            : "No reviews yet"}
        </span>
      </a>
      <p className="desc">
        {product.description && product.description.length > 220 ? (
          <>
            {product.description.slice(0, 200).replace(/\s+\S*$/, "")}…{" "}
            <a className="under" href="#specifications">
              Full description
            </a>
          </>
        ) : (
          product.description ||
          "The product description has not been published yet."
        )}
      </p>
      {demo && (
        <p className="demo-note">
          Demo listing. Images, price, specifications and inventory are
          illustrative.
        </p>
      )}
      <div className="row pricefield">
        <strong className="price">{displayMoney(price)}</strong>
        {price < product.originalPrice && (
          <>
            <del>{displayMoney(product.originalPrice)}</del>
            <span className="saving">
              Save {displayMoney(product.originalPrice - price)}
            </span>
          </>
        )}
      </div>
      <div className="stock" data-sold={sold}>
        <b>{sold ? "Out of stock" : product.availability}</b>
        {!sold && !!product.stock && <> · {product.stock} available</>}
      </div>
      <div className="buy">
        <div className="qty">
          <button
            disabled={disabled || amount <= 1}
            onClick={() => adjust(-1)}
            aria-label="Decrease quantity"
          >
            <Minus />
          </button>
          <output aria-live="polite">{amount}</output>
          <button
            disabled={disabled || amount >= remaining}
            onClick={() => adjust(1)}
            aria-label="Increase quantity"
          >
            <Plus />
          </button>
        </div>
        {button}
      </div>
      <div className="tools">
        <WishlistButton productId={product.id} />
        <CompareButton catalog product={product} />
        {comparison.length > 0 && (
          <Link href="/compare" className="under" prefetch={false}>
            View list
          </Link>
        )}
      </div>
      <div className="perks">
        <a href="#compatibility">
          <Ruler />
          <span className="under">Will it fit my build?</span>
        </a>
        <a
          href="#support"
          onClick={() =>
            document.getElementById("support")?.setAttribute("open", "")
          }
        >
          <ShieldCheck />
          {listedWarranty(product) || "Warranty information"}
        </a>
        <Link href="/orders" prefetch={false}>
          <Package />
          Track your order in your account
        </Link>
      </div>
      <div ref={measureActionBar} className="forge-mobile-buybar">
        <div>
          <strong>{displayMoney(price * amount)}</strong>
          <span>
            {amount} × {displayMoney(price)}
          </span>
        </div>
        {button}
      </div>
    </div>
  );
}

function RelatedCards({ product }: { product: Product }) {
  const selected = useForgeStore((s) => s.comparison.length);
  const [page, setPage] = useState(0);
  const { target, ready } = useNearViewport<HTMLElement>();
  const related = useQuery({
    enabled: ready,
    queryKey: ["products", product.id, "related"],
    queryFn: () => ProductService.related(product.id).then(requireSuccess),
  });
  const loading = (!ready && !related.data) || related.isLoading;
  const others = (related.data?.data ?? []).filter((p) => p.id !== product.id);
  const pages = Math.max(1, Math.ceil(others.length / 2));
  const current = Math.min(page, pages - 1);
  const group = categoryEntry(product.category).label;
  return (
    <section ref={target} className="detail-related">
      <div className="workshop-detail">
        <div className="gutter">
          <div className="line compare-title">
            <h2 className="display">Compare {group.toLowerCase()}.</h2>
            <Link className="under" href={categoryHref(product.category)} prefetch={false}>
              Explore {group.toLowerCase()} <ArrowRight />
            </Link>
          </div>
          {related.isError ? (
            <p role="alert">
              Couldn’t load related products.{" "}
              <button className="under" onClick={() => related.refetch()}>
                Retry
              </button>
            </p>
          ) : (
            !loading &&
            !others.length && <p>No other products in this category yet.</p>
          )}
        </div>
      </div>
      <div className="gear-catalog">
        <div className="gutter">
          <div
            className="items grid"
            aria-live="polite"
            aria-busy={loading}
          >
            {[product, ...others.slice(current * 2, current * 2 + 2)].map(
              (p) => (
                <ProductCard
                  key={p.id}
                  catalog
                  product={p}
                  sizes="(max-width: 680px) 33vw, (max-width: 880px) 46vw, 31vw"
                />
              ),
            )}
            {loading && (
              <>
                <ProductPlaceholder />
                <ProductPlaceholder />
              </>
            )}
          </div>
        </div>
      </div>
      <div className="workshop-detail">
        <div className="gutter">
          <div className="choice">
            <span aria-live="polite">{selected} of 4 selected</span>
            {pages > 1 && (
              <nav className="row" aria-label="Related products">
                <button
                  disabled={!current}
                  onClick={() => setPage(current - 1)}
                >
                  Previous
                </button>
                <span>
                  {current + 1} / {pages}
                </span>
                <button
                  disabled={current >= pages - 1}
                  onClick={() => setPage(current + 1)}
                >
                  Next
                </button>
              </nav>
            )}
            <Link className="black" href="/compare" prefetch={false}>
              View comparison <ArrowRight />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductDetails({ product }: { product: Product }) {
  useEffect(() => {
    rememberView(product.id);
  }, [product.id]);
  return (
    <>
      <div className="workshop-detail">
        <div className="gutter" id="overview">
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href="/" prefetch={false}>Home</Link>
            <ChevronRight />
            <Link href="/products" prefetch={false}>Shop all</Link>
            <ChevronRight />
            <Link href={categoryHref(product.category)} prefetch={false}>
              {categoryEntry(product.category).label}
            </Link>
            <ChevronRight />
            <strong>{product.name}</strong>
          </nav>
          <section className="intro" aria-label="Product overview">
            <ProductMedia product={product} />
            <BuyBox product={product} />
          </section>
        </div>
        <ProductSections
          sections={[
            { id: "features", label: "The upgrade" },
            { id: "specifications", label: "Specs" },
            { id: "compatibility", label: "Compatibility" },
            ...(getProductProfile(product)
              ? [{ id: "pairs", label: "Pairs well with" }]
              : []),
            {
              id: "reviews",
              label: "Reviews (" + product.ratings.totalReviews + ")",
            },
            { id: "questions", label: "Store guide" },
          ]}
        />
        <Reveal>
          <ProductStory product={product} />
        </Reveal>
        <Reveal>
          <ProductTechnicalDetails product={product} />
        </Reveal>
        <ProductComplements product={product} />
        <Reveal>
          <ReviewList product={product} />
        </Reveal>
        <ProductFAQ product={product} />
      </div>
      <RelatedCards product={product} />
    </>
  );
}
