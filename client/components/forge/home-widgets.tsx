"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ProductService } from "@/services/product-service";
import { requireSuccess } from "@/lib/query-result";
import { ProductGrid } from "@/components/product-grid";
import { Community } from "./community";
import { cn } from "@/lib/utils";

export function HomeCollections() {
  const [tab, setTab] = useState("Featured");
  const featured = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => ProductService.featured().then(requireSuccess),
  });
  const arrivals = useQuery({
    queryKey: ["products", "home-arrivals"],
    enabled: tab === "New arrivals",
    queryFn: () =>
      ProductService.list({
        limit: 8,
        sort: "-created_at",
        availability: "In Stock",
      }).then(requireSuccess),
  });
  const deals = useQuery({
    queryKey: ["products", "home-deals"],
    queryFn: () =>
      ProductService.list({
        limit: 4,
        discounted: true,
        sort: "-discount_percentage",
      }).then(requireSuccess),
    enabled: tab === "On sale",
  });
  const active =
    tab === "New arrivals" ? arrivals : tab === "On sale" ? deals : featured;
  const products = (active.data?.data ?? [])
    .filter((p) => tab !== "On sale" || (p.discountPercentage ?? 0) > 0)
    .slice(0, 4);
  function handleTabKey(event: React.KeyboardEvent<HTMLDivElement>) {
    const labels = ["Featured", "On sale", "New arrivals"];
    let next = labels.indexOf(tab);
    if (event.key === "ArrowRight") next = (next + 1) % labels.length;
    else if (event.key === "ArrowLeft")
      next = (next + labels.length - 1) % labels.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = labels.length - 1;
    else return;
    event.preventDefault();
    setTab(labels[next]);
    const buttons =
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button");
    buttons[next]?.focus();
  }
  return (
    <>
      <div className="workshop-tabs-row">
        <div
          className="workshop-tabs"
          role="tablist"
          aria-label="Product collections"
          onKeyDown={handleTabKey}
        >
          {["Featured", "On sale", "New arrivals"].map((label) => (
            <button
              role="tab"
              tabIndex={tab === label ? 0 : -1}
              id={`tab-${label.replaceAll(" ", "-")}`}
              aria-controls="home-product-panel"
              aria-selected={tab === label}
              key={label}
              onClick={() => setTab(label)}
              className={cn(tab === label && "is-active")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div
        id="home-product-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab.replaceAll(" ", "-")}`}
      >
        <ProductGrid
          compact
          className="workshop-grid"
          products={products}
          isLoading={active.isLoading}
          isError={active.isError}
          errorMessage={active.error?.message}
          onRetry={() => active.refetch()}
          loadingCount={4}
        />
      </div>
    </>
  );
}

export function HomeRecommendations() {
  const top = useQuery({
    queryKey: ["products", "top"],
    queryFn: () => ProductService.top().then(requireSuccess),
  });
  const arrivals = useQuery({
    queryKey: ["products", "home-arrivals"],
    queryFn: () =>
      ProductService.list({
        limit: 8,
        sort: "-created_at",
        availability: "In Stock",
      }).then(requireSuccess),
    enabled: !top.data?.data?.length,
  });
  const hasFavorites = !!top.data?.data?.length;
  const recommendations = hasFavorites ? top : arrivals;
  const products = (recommendations.data?.data ?? []).slice(0, 4);
  const [first, setFirst] = useState(0);
  const rotate = (direction: number) =>
    setFirst(
      (index) => (index + direction + products.length) % products.length,
    );
  return (
    <>
      <div className="workshop-heading">
        <h2>{hasFavorites ? "Player favorites" : "New arrivals"}</h2>
        <Link href="/compare" className="workshop-link">
          Compare products <ArrowUpRight />
        </Link>
      </div>
      <div aria-live="polite">
        <ProductGrid
          compact
          className="workshop-grid"
          products={[...products.slice(first), ...products.slice(0, first)]}
          isLoading={recommendations.isLoading}
          isError={recommendations.isError}
          errorMessage={recommendations.error?.message}
          onRetry={() => recommendations.refetch()}
          loadingCount={3}
        />
      </div>
      <div className="favorites-more">
        <Link
          className="workshop-link"
          href={hasFavorites ? "/products?minRating=4" : "/products"}
        >
          {hasFavorites ? "Explore top-rated gear" : "Explore new arrivals"}{" "}
          <ArrowUpRight />
        </Link>
        {products.length > 3 && !recommendations.isError && (
          <div className="review-controls">
            <button
              aria-label="Previous recommendation"
              onClick={() => rotate(-1)}
            >
              <ChevronLeft />
            </button>
            <button aria-label="Next recommendation" onClick={() => rotate(1)}>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
export function HomeCommunity() {
  const featured = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => ProductService.featured().then(requireSuccess),
  });
  const top = useQuery({
    queryKey: ["products", "top"],
    queryFn: () => ProductService.top().then(requireSuccess),
  });
  const product = top.data?.data?.[0] ?? featured.data?.data?.[0];
  return <Community key={product?.id} product={product} />;
}
