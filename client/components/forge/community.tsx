"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ReviewService } from "@/services/review-service";
import { requireSuccess } from "@/lib/query-result";
import { RatingStars } from "@/components/rating-stars";
import type { Product } from "@/lib/types";

export function Community({ product }: { product?: Product }) {
  const reviews = useQuery({
    queryKey: ["reviews", "home", product?.id],
    enabled: !!product,
    queryFn: () =>
      ReviewService.getProductReviews(product!.id, { limit: 3 }).then(
        requireSuccess,
      ),
  });
  const [index, setIndex] = useState(0);
  const items = reviews.data?.data ?? [];
  const current = items[index] ?? items[0];
  if (!current) {
    return (
      <div className="workshop-review" role="status">
        {reviews.isLoading ? (
          "Loading player feedback…"
        ) : reviews.isError ? (
          <button className="workshop-link" onClick={() => reviews.refetch()}>
            Retry loading reviews
          </button>
        ) : (
          <p>What do you play on? Share your experience with your gear.</p>
        )}
        <Link
          className="workshop-link"
          href={product ? `/products/${product.id}#reviews` : "/products"}
        >
          {product ? "View product reviews" : "Find your gear"} <ArrowUpRight />
        </Link>
      </div>
    );
  }
  return (
    <div className="workshop-review">
      <div>
        <RatingStars value={current.rating} />
        <strong>{product?.name}</strong>
      </div>
      <blockquote aria-live="polite" key={current.id}>
        {current.title && <strong>{current.title}</strong>}
        {current.comment && <p>“{current.comment}”</p>}
      </blockquote>
      {items.length > 1 && (
        <div className="review-controls">
          <button
            aria-label="Previous review"
            onClick={() => setIndex((index + items.length - 1) % items.length)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next review"
            onClick={() => setIndex((index + 1) % items.length)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <Link className="workshop-link" href={`/products/${product?.id}#reviews`}>
        Read reviews <ArrowUpRight />
      </Link>
    </div>
  );
}
