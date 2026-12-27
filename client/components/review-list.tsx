"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronRight, ChevronLeft, Star } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useProductReviews } from "@/hooks/use-reviews";
import type { Product } from "@/lib/types";
import type { ReviewsQuery } from "@/services/review-service";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "./ui/dialog";
import dynamic from "next/dynamic";
import { useNearViewport } from "@/hooks/use-near-viewport";

const MyProductReview = dynamic(
  () => import("./my-product-review").then((mod) => mod.MyProductReview),
  { loading: () => <p role="status">Loading review form…</p> },
);

export function Stars({ value }: { value: number }) {
  return (
    <span
      role="img"
      aria-label={value.toFixed(1) + " out of 5 stars"}
      className="stars"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          fill={n <= Math.round(value) ? "currentColor" : "none"}
          aria-hidden
        />
      ))}
    </span>
  );
}

// Keep the public API's twenty-review batches and show two at a time.
const batch = 20;
const size = 2;
export function ReviewList({ product }: { product: Product }) {
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<ReviewsQuery["sort"]>("recent");
  const start = page * size;
  const { target, ready } = useNearViewport<HTMLElement>();
  const { data, isLoading, error, refetch } = useProductReviews(product.id, {
    page: Math.floor(start / batch) + 1,
    limit: batch,
    sort,
  }, ready);
  const reviews = data?.data ?? [];
  const total = data?.pagination?.total ?? reviews.length;
  const pages = Math.max(1, Math.ceil(total / size));
  useEffect(() => {
    if (data && page >= pages) setPage(pages - 1);
  }, [page, pages, data]);
  const avg = product.ratings.average;
  const offset = start % batch;
  return (
    <section ref={target} className="gutter block" id="reviews">
      <div className="row split reviews-head">
        <h2 className="display">Player feedback.</h2>
        <select
          aria-label="Sort reviews"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as ReviewsQuery["sort"]);
            setPage(0);
          }}
        >
          <option value="recent">Most recent</option>
          <option value="highest">Highest rated</option>
          <option value="lowest">Lowest rated</option>
        </select>
      </div>
      <div className="feedback">
        <div>
          <div className="row">
            <strong className="score">
              {product.ratings.totalReviews ? avg.toFixed(1) : "–"}
            </strong>
            <div>
              <Stars value={avg} />
              <div>
                {product.ratings.totalReviews}{" "}
                {product.ratings.totalReviews === 1 ? "review" : "reviews"}
              </div>
            </div>
          </div>
          {total > reviews.length && (
            <small>
              Breakdown for reviews {start - offset + 1} to{" "}
              {start - offset + reviews.length}
            </small>
          )}
          {reviews.length > 0 && (
            <div className="hist">
              {[5, 4, 3, 2, 1].map((n) => {
                const count = reviews.filter(
                  (r) => Math.round(r.rating) === n,
                ).length;
                return (
                  <div key={n}>
                    <span>{n} ★</span>
                    <i>
                      <b
                        style={{ width: (100 * count) / reviews.length + "%" }}
                      />
                    </i>
                    <span>{count}</span>
                  </div>
                );
              })}
            </div>
          )}
          <Dialog>
            <DialogTrigger asChild>
              <button className="black">
                Write a review <ArrowUpRight />
              </button>
            </DialogTrigger>
            <DialogContent className="detail-review-dialog">
              <DialogTitle>Your review</DialogTitle>
              <DialogDescription>{product.name}</DialogDescription>
              <MyProductReview productId={product.id} />
            </DialogContent>
          </Dialog>
        </div>
        <div aria-live="polite">
          {(!ready && !data) || isLoading ? (
            <p role="status">Loading reviews…</p>
          ) : error ? (
            <p role="alert">
              Couldn’t load reviews.{" "}
              <button className="under" onClick={() => refetch()}>
                Retry
              </button>
            </p>
          ) : !total ? (
            <p className="note">
              No reviews yet. Be the first to review this product!
            </p>
          ) : (
            reviews.slice(offset, offset + size).map((review) => (
              <article className="review pop" key={review.id}>
                <div className="row split">
                  <Stars value={review.rating} />
                  <small>
                    {review.createdAt &&
                      formatDistanceToNow(new Date(review.createdAt), {
                        addSuffix: true,
                      })}
                  </small>
                </div>
                {review.title && <h3>{review.title}</h3>}
                <p>{review.comment}</p>
                <small>
                  {review.userName || "Anonymous"}
                  {review.verifiedPurchase ? " · Verified purchase" : ""}
                </small>
              </article>
            ))
          )}
          {(pages > 1 || page > 0) && (
            <nav aria-label="Review pages" className="row split review-buttons">
              <span>
                {isLoading ? "Loading…" : "Page " + (page + 1) + " of " + pages}
              </span>
              <div>
                <button
                  aria-label="Previous reviews"
                  disabled={isLoading || !page}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next reviews"
                  disabled={isLoading || page >= pages - 1}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
